import JSZip from 'jszip';
import { aiAvailability, aiChat, aiJson, imageMessage } from '../ai';
import { documentAnalysisPrompt } from '../ai/prompts';
import type { DocumentAnalysis, Difficulty } from '../types';
import { allTopics, canonicalSubject, findTopics } from '../knowledge';
import { clamp, extensionOf, normalizeText } from '../utils';

const MAX_SIZE = 30 * 1024 * 1024;
export const SUPPORTED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'txt', 'docx'];

export function isSupportedFile(file: File): boolean {
  return SUPPORTED_EXTENSIONS.includes(extensionOf(file.name));
}

export function fileToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Datei konnte nicht gelesen werden.'));
    reader.readAsDataURL(blob);
  });
}

async function extractPdf(blob: Blob): Promise<{ text: string; pageCount: number }> {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const data = new Uint8Array(await blob.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const parts: string[] = [];
  for (let page = 1; page <= pdf.numPages; page += 1) {
    const pdfPage = await pdf.getPage(page);
    const content = await pdfPage.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    if (strings.length) parts.push(`[Seite ${page}]\n${strings.join(' ')}`);
  }
  return { text: parts.join('\n\n').trim(), pageCount: pdf.numPages };
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

async function extractDocx(blob: Blob): Promise<{ text: string; pageCount?: number }> {
  const zip = await JSZip.loadAsync(blob);
  const documentFile = zip.file('word/document.xml');
  if (!documentFile) throw new Error('Die DOCX-Datei enthält kein word/document.xml.');
  const xml = await documentFile.async('string');
  const text = decodeXmlEntities(
    xml
      .replace(/<w:tab[^>]*\/>/g, '\t')
      .replace(/<w:br[^>]*\/>/g, '\n')
      .replace(/<\/w:p>/g, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { text };
}

export async function extractDocument(file: File): Promise<{ text: string; pageCount?: number }> {
  if (file.size > MAX_SIZE) throw new Error('Die Datei ist größer als 30 MB. Bitte verkleinere sie zuerst.');
  const ext = extensionOf(file.name);
  if (!SUPPORTED_EXTENSIONS.includes(ext)) {
    throw new Error(`Format .${ext} wird nicht unterstützt. Erlaubt: PDF, JPG, PNG, TXT, DOCX.`);
  }
  if (ext === 'pdf') return extractPdf(file);
  if (ext === 'docx') return extractDocx(file);
  if (ext === 'txt') return { text: (await file.text()).trim() };
  return { text: '' };
}

export async function pdfToImageDataUrls(blob: Blob, maxPages = 4, scale = 1.6): Promise<string[]> {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const data = new Uint8Array(await blob.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const images: string[] = [];
  const pages = Math.min(pdf.numPages, maxPages);
  for (let pageNumber = 1; pageNumber <= pages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    images.push(canvas.toDataURL('image/jpeg', 0.82));
  }
  return images;
}

const TASK_TYPE_PATTERNS: { label: string; patterns: RegExp[] }[] = [
  { label: 'Multiple Choice', patterns: [/kreuze/i, /multiple choice/i, /wähle aus/i, /richtige aussage/i] },
  { label: 'Rechenaufgabe', patterns: [/berechne/i, /rechne/i, /bestimme/i, /löse/i, /gleichung/i] },
  { label: 'Kurzantwort', patterns: [/nenne/i, /gib an/i, /was ist/i, /definiere/i, /erkläre kurz/i] },
  { label: 'Textproduktion', patterns: [/schreibe/i, /verfasse/i, /erörter/i, /begründe/i, /analysiere/i, /interpretiere/i] },
  { label: 'Lückentext', patterns: [/lücke/i, /ergänze/i, /einsetzen/i] },
  { label: 'Tabelle', patterns: [/tabelle/i, /trage ein/i, /zuordnen/i] },
  { label: 'Diagramm', patterns: [/diagramm/i, /skizze/i, /zeichne/i] },
  { label: 'Transfer', patterns: [/übertrage/i, /alltag/i, /beispiel/i, /bewerte/i] },
];

const DIFFICULTY_HINTS: { label: Difficulty; patterns: RegExp[] }[] = [
  { label: 'schwer', patterns: [/begründe/i, /analysiere/i, /bewerte/i, /transfer/i, /erörtere/i] },
  { label: 'leicht', patterns: [/nenne/i, /was ist/i, /lücke/i, /kreuze/i, /grundlage/i] },
];

export function heuristicAnalysis(doc: { name: string; text: string; gradeLevel?: string }): DocumentAnalysis {
  const haystack = normalizeText(`${doc.name}\n${doc.text}`);
  const extractedTypes = TASK_TYPE_PATTERNS.filter((entry) => entry.patterns.some((pattern) => pattern.test(haystack))).map((entry) => entry.label);
  const difficulty = DIFFICULTY_HINTS.find((entry) => entry.patterns.some((pattern) => pattern.test(haystack)))?.label ?? 'mittel';

  let bestSubject = 'Sonstiges';
  let bestTopic = 'Unbestimmtes Thema';
  let bestScore = 0;
  if (haystack.length > 20) {
    for (const topic of allTopics) {
      const tokens = normalizeText(`${topic.title} ${topic.aliases.join(' ')} ${topic.keyPoints.join(' ')} ${topic.definitions.map((definition) => definition.term).join(' ')}`)
        .split(' ')
        .filter((token) => token.length > 4);
      let score = 0;
      for (const token of tokens) if (haystack.includes(token)) score += 1;
      if (score > bestScore) {
        bestScore = score;
        bestSubject = topic.subject;
        bestTopic = topic.title;
      }
    }
  }

  const keywords = [...new Set(
    doc.text
      .replace(/[^\p{L}\s-]/gu, ' ')
      .split(/\s+/)
      .filter((word) => word.length > 5)
      .map((word) => word.toLowerCase())
      .filter((word, index, list) => list.indexOf(word) === index),
  )].slice(0, 12);

  const lines = doc.text.split('\n').filter((line) => line.trim());
  const structure: string[] = [];
  if (lines.length) structure.push('Kopf / Einleitung');
  if (/aufgabe\s*1/i.test(doc.text)) structure.push('Nummerierte Aufgaben');
  if (/lösung|erwartungshorizont/i.test(doc.text)) structure.push('Lösungsteil');
  if (extractedTypes.length) structure.push(`Aufgabentypen: ${extractedTypes.join(', ')}`);

  return {
    subject: bestSubject,
    topic: bestSubject === 'Sonstiges' ? 'Unbestimmtes Thema' : bestTopic,
    gradeLevel: doc.gradeLevel || '',
    difficulty,
    taskTypes: extractedTypes.length ? extractedTypes : ['Unklar (kein Text erkannt)'],
    structure,
    keywords,
    summary: doc.text
      ? `${doc.text.slice(0, 220).replace(/\s+/g, ' ').trim()}${doc.text.length > 220 ? ' …' : ''}`
      : 'Kein eingebetteter Text vorhanden. Für Bilder und Scans ist ein multimodaler KI-Anbieter nötig.',
    confidence: clamp(0.25 + bestScore * 0.03 + (doc.text.length > 100 ? 0.15 : 0), 0, 0.72),
    source: 'heuristic',
  };
}

export async function analyzeDocument(document: {
  name: string;
  text: string;
  gradeLevel: string;
  blob?: Blob;
  mime?: string;
}): Promise<DocumentAnalysis> {
  const base = heuristicAnalysis(document);
  const availability = aiAvailability();
  if (!availability.ready) return base;
  try {
    if (!document.text.trim() && document.blob && document.mime?.startsWith('image/')) {
      const dataUrl = await fileToDataUrl(document.blob);
      const prompt = documentAnalysisPrompt({ name: document.name, text: '(Bild ohne eingebetteten Text – analysiere das Bild)', gradeLevel: document.gradeLevel });
      const result = await aiChat(
        [
          { role: 'system', content: `${prompt.system}\n\nDu erhältst ein Foto oder einen Scan eines Arbeitsblatts. Lies es sorgfältig. Wenn Handschrift oder Bildqualität unsicher ist, senke confidence und erwähne es in summary.` },
          { role: 'user', content: prompt.user, images: [imageMessage(dataUrl)] },
        ],
        { json: true, maxTokens: 1800 },
      );
      const parsed = JSON.parse(result.text.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim()) as Partial<DocumentAnalysis>;
      return normalizeAnalysis(parsed, base, 'ai');
    }
    if (!document.text.trim()) return base;
    const { data } = await aiJson<Partial<DocumentAnalysis>>(
      documentAnalysisPrompt({ name: document.name, text: document.text, gradeLevel: document.gradeLevel }),
      { maxTokens: 1600 },
    );
    return normalizeAnalysis(data, base, 'ai');
  } catch (error) {
    return { ...base, summary: `${base.summary}\n\nKI-Analyse nicht verfügbar (${error instanceof Error ? error.message : 'unbekannter Fehler'}); diese Einschätzung stammt aus der lokalen Heuristik.` };
  }
}

function normalizeAnalysis(raw: Partial<DocumentAnalysis>, fallback: DocumentAnalysis, source: 'ai' | 'heuristic'): DocumentAnalysis {
  const strings = (value: unknown): string[] => Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  const subject = canonicalSubject(typeof raw.subject === 'string' && raw.subject.trim() ? raw.subject.trim() : fallback.subject);
  const difficulty: Difficulty = ['leicht', 'mittel', 'schwer'].includes(String(raw.difficulty)) ? (raw.difficulty as Difficulty) : fallback.difficulty;
  return {
    subject,
    topic: typeof raw.topic === 'string' && raw.topic.trim() ? raw.topic.trim() : fallback.topic,
    gradeLevel: typeof raw.gradeLevel === 'string' ? raw.gradeLevel : fallback.gradeLevel,
    difficulty,
    taskTypes: strings(raw.taskTypes).length ? strings(raw.taskTypes) : fallback.taskTypes,
    structure: strings(raw.structure).length ? strings(raw.structure) : fallback.structure,
    keywords: strings(raw.keywords).length ? strings(raw.keywords) : fallback.keywords,
    summary: typeof raw.summary === 'string' && raw.summary.trim() ? raw.summary.trim() : fallback.summary,
    confidence: clamp(Number(raw.confidence) || 0.8, 0, 1),
    source,
  };
}

export function suggestTopics(text: string, subject: string, limit = 4): string[] {
  const found = findTopics(text.slice(0, 4000), subject, limit);
  return found.map((topic) => topic.title);
}
