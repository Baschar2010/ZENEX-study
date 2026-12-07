import { aiAvailability, aiChat, aiJson, imageMessage } from '../ai';
import { correctionPrompt } from '../ai/prompts';
import type { CorrectionResult } from '../types';
import { extractDocument, fileToDataUrl, pdfToImageDataUrls } from '../documents';
import { clamp, normalizeText, percent, stripMarkdown } from '../utils';

export interface CheckRequest {
  title: string;
  subject: string;
  gradeLevel: string;
  task: string;
  answerText: string;
  solution?: string;
  maxPoints: number;
  files?: File[];
}

interface AiCorrection {
  score?: number;
  maxScore?: number;
  verdict?: string;
  criteria?: { label?: string; points?: number; maxPoints?: number; comment?: string; status?: string }[];
  feedback?: string;
  improvements?: string[];
  uncertain?: boolean;
}

function parseNumbers(text: string): number[] {
  const matches = text.match(/-?\d+(?:[.,]\d+)?/g) ?? [];
  return matches.map((value) => Number(value.replace(',', '.'))).filter((value) => Number.isFinite(value));
}

function keywords(text: string): string[] {
  const stop = new Set(['oder', 'aber', 'weil', 'wenn', 'dann', 'eine', 'einer', 'eines', 'einem', 'einen', 'dieser', 'diese', 'dieses', 'werden', 'wird', 'wurde', 'sind', 'ist', 'haben', 'hat', 'auch', 'sich', 'nicht', 'kann', 'muss', 'soll', 'über', 'unter', 'zwischen', 'durch', 'nach', 'beim', 'zum', 'zur', 'des', 'dem', 'den', 'der', 'die', 'das']);
  return [...new Set(
    normalizeText(text)
      .split(/[\s.,;:!?()"'„“]+/)
      .filter((word) => word.length > 4 && !stop.has(word) && !/^\d+$/.test(word)),
  )];
}

function heuristicCorrection(request: CheckRequest): CorrectionResult {
  const answer = request.answerText.trim();
  const hasReference = Boolean(request.solution?.trim());
  const base: CorrectionResult = {
    id: `corr_${Date.now()}`,
    title: request.title || 'Lösungsprüfung',
    subject: request.subject,
    mode: 'text',
    inputText: answer,
    score: 0,
    maxScore: request.maxPoints,
    verdict: 'unklar',
    criteria: [],
    feedback: '',
    improvements: [],
    uncertain: true,
    source: 'heuristic',
    createdAt: new Date().toISOString(),
  };

  if (!answer) {
    return {
      ...base,
      feedback: 'Es wurde keine Antwort erkannt. Bitte tippe deine Lösung ein oder lade ein klar lesbares Foto bzw. PDF hoch.',
    };
  }

  if (!hasReference) {
    const hasSteps = /[=+\-*/]|\bweil\b|\bdann\b|\bdaher\b|\bzuerst\b/i.test(answer);
    return {
      ...base,
      feedback: [
        '**Offline-Prüfung ohne Musterlösung**',
        `Deine Antwort umfasst ${answer.split(/\s+/).length} Wörter${hasSteps ? ' und enthält nachvollziehbare Ansätze (Rechenzeichen oder Begründungswörter).' : '.'}`,
        'Ohne Musterlösung und ohne KI kann ich die fachliche Richtigkeit nicht zuverlässig bewerten. Hinterlege eine Musterlösung oder verbinde einen KI-Anbieter für eine inhaltliche Korrektur.',
      ].join('\n\n'),
      criteria: [
        { label: 'Antwort vorhanden', points: 0, maxPoints: 0, comment: 'Antwort wurde erkannt.', status: 'ok' },
        { label: 'Fachliche Prüfung', points: 0, maxPoints: request.maxPoints, comment: 'Ohne Referenz oder KI nicht möglich.', status: 'uncertain' },
        { label: 'Nachvollziehbarkeit', points: hasSteps ? Math.round(request.maxPoints * 0.2) : 0, maxPoints: Math.round(request.maxPoints * 0.2), comment: hasSteps ? 'Ansätze sind erkennbar, aber nicht fachlich geprüft.' : 'Kein erkennbarer Lösungsweg.', status: hasSteps ? 'partial' : 'missing' },
      ],
    };
  }

  const expected = request.solution!.trim();
  const expectedNumbers = parseNumbers(expected);
  const answerNumbers = parseNumbers(answer);
  const expectedKeywords = keywords(expected);
  const presentKeywords = expectedKeywords.filter((word) => normalizeText(answer).includes(word));
  const coverage = expectedKeywords.length ? presentKeywords.length / expectedKeywords.length : 0;

  const numberMatch = expectedNumbers.length
    ? expectedNumbers.some((value) => answerNumbers.some((candidate) => Math.abs(candidate - value) < 0.011))
    : false;

  const ratio = expectedNumbers.length ? (numberMatch ? 0.9 : Math.min(coverage, 0.55)) : coverage;
  const score = Math.round(clamp(ratio, 0, 1) * request.maxPoints * 2) / 2;
  const verdict: CorrectionResult['verdict'] = ratio >= 0.85 ? 'richtig' : ratio >= 0.4 ? 'teilweise' : answer ? 'falsch' : 'unklar';
  const missing = expectedKeywords.filter((word) => !normalizeText(answer).includes(word)).slice(0, 8);

  const criteria: CorrectionResult['criteria'] = [];
  if (expectedNumbers.length) {
    criteria.push({
      label: 'Rechenergebnis',
      points: numberMatch ? Math.round(request.maxPoints * 0.6 * 2) / 2 : 0,
      maxPoints: Math.round(request.maxPoints * 0.6 * 2) / 2,
      comment: numberMatch ? 'Die Antwort enthält das erwartete Ergebnis.' : 'Das erwartete Ergebnis wurde nicht gefunden. Prüfe Rechenweg und Einheiten.',
      status: numberMatch ? 'ok' : 'missing',
    });
  }
  criteria.push({
    label: 'Fachliche Stichpunkte',
    points: Math.round(clamp(coverage, 0, 1) * request.maxPoints * 0.4 * 2) / 2,
    maxPoints: Math.round(request.maxPoints * 0.4 * 2) / 2,
    comment: coverage > 0 ? `${Math.round(coverage * 100)} % der Schlüsselbegriffe erkannt.` : 'Keine Schlüsselbegriffe der Musterlösung erkannt.',
    status: coverage > 0.7 ? 'ok' : coverage > 0.3 ? 'partial' : 'missing',
  });

  return {
    ...base,
    score,
    verdict,
    criteria,
    feedback: [
      '**Offline-Abgleich mit der Musterlösung**',
      `Erkannter Abgleich: ${percent(score, request.maxPoints)} %. ${verdict === 'richtig' ? 'Die Antwort deckt die Musterlösung weitgehend ab.' : verdict === 'teilweise' ? 'Ansätze sind vorhanden, aber wichtige Bestandteile fehlen.' : 'Die Antwort weicht deutlich von der Musterlösung ab.'}`,
      missing.length ? `Noch nicht erkannt: ${missing.join(', ')}.` : 'Alle zentralen Stichpunkte wurden erkannt.',
      'Hinweis: Dieser Abgleich prüft Stichwörter und Zahlen, nicht die volle fachliche Bedeutung. Für eine differenzierte Bewertung einen KI-Anbieter verbinden.',
    ].join('\n\n'),
    improvements: missing.length ? [`Ergänze: ${missing.slice(0, 4).join(', ')}.`, 'Schreibe den Lösungsweg mit Zwischenschritten und Einheiten auf.'] : ['Füge eine kurze Begründung hinzu, warum das Ergebnis gilt.'],
  };
}

function normalizeAiCorrection(raw: AiCorrection, request: CheckRequest, mode: 'text' | 'image' | 'pdf', inputText: string): CorrectionResult {
  const validStatus = ['ok', 'partial', 'missing', 'uncertain'];
  const criteria = Array.isArray(raw.criteria)
    ? raw.criteria
        .filter((criterion) => criterion && typeof criterion.label === 'string')
        .map((criterion) => ({
          label: criterion.label!,
          points: clamp(Number(criterion.points) || 0, 0, Number(criterion.maxPoints) || request.maxPoints),
          maxPoints: clamp(Number(criterion.maxPoints) || 1, 0.5, request.maxPoints),
          comment: typeof criterion.comment === 'string' ? criterion.comment : '',
          status: (validStatus.includes(String(criterion.status)) ? criterion.status : 'partial') as CorrectionResult['criteria'][number]['status'],
        }))
    : [];
  const rawScore = Number(raw.score);
  const score = clamp(Number.isFinite(rawScore) ? Math.round(rawScore * 2) / 2 : 0, 0, request.maxPoints);
  const verdict: CorrectionResult['verdict'] = ['richtig', 'teilweise', 'falsch', 'unklar'].includes(String(raw.verdict))
    ? (raw.verdict as CorrectionResult['verdict'])
    : score >= request.maxPoints * 0.85 ? 'richtig' : score > 0 ? 'teilweise' : 'falsch';
  return {
    id: `corr_${Date.now()}`,
    title: request.title || 'Lösungsprüfung',
    subject: request.subject,
    mode,
    inputText,
    score,
    maxScore: request.maxPoints,
    verdict,
    criteria,
    feedback: typeof raw.feedback === 'string' ? raw.feedback : '',
    improvements: Array.isArray(raw.improvements) ? raw.improvements.filter((item): item is string => typeof item === 'string') : [],
    uncertain: Boolean(raw.uncertain) || criteria.some((criterion) => criterion.status === 'uncertain'),
    source: 'ai',
    createdAt: new Date().toISOString(),
  };
}

export async function checkSolution(request: CheckRequest): Promise<CorrectionResult> {
  const files = request.files ?? [];
  const imageFiles = files.filter((file) => file.type.startsWith('image/'));
  const pdfFiles = files.filter((file) => file.type === 'application/pdf');
  const mode: CorrectionResult['mode'] = imageFiles.length ? 'image' : pdfFiles.length ? 'pdf' : 'text';
  const availability = aiAvailability();

  if (!availability.ready) {
    const result = heuristicCorrection(request);
    if (files.length) {
      result.mode = mode;
      result.uncertain = true;
      result.feedback = `**Offline-Modus: Datei kann nicht inhaltlich geprüft werden.**\n\nIm Offline-Modus ist keine Handschrift- oder Bilderkennung verfügbar. Die Datei wurde nicht bewertet. Bitte tippe deine Lösung ein, damit sie mit einer hinterlegten Musterlösung abgeglichen werden kann, oder verbinde einen multimodalen KI-Anbieter (z. B. Gemini oder ein Vision-fähiges OpenAI-Modell).\n\n${result.feedback}`;
      result.criteria = [
        ...result.criteria,
        { label: 'Handschrift / Datei', points: 0, maxPoints: 0, comment: 'Offline nicht auswertbar.', status: 'uncertain' },
      ];
      result.verdict = 'unklar';
      result.score = 0;
    }
    return result;
  }

  let text = request.answerText.trim();
  let images: string[] = [];
  let ocrUncertain = false;

  if (imageFiles.length) {
    images = await Promise.all(imageFiles.slice(0, 3).map((file) => fileToDataUrl(file)));
    ocrUncertain = true;
  }
  if (pdfFiles.length) {
    for (const file of pdfFiles.slice(0, 2)) {
      const extracted = await extractDocument(file);
      if (extracted.text.trim()) {
        text += `\n\n[Inhalt aus PDF ${file.name}]\n${extracted.text.slice(0, 6000)}`;
      } else {
        const pages = await pdfToImageDataUrls(file, 3);
        images.push(...pages);
        ocrUncertain = true;
      }
    }
  }

  try {
    const prompt = correctionPrompt({
      subject: request.subject,
      gradeLevel: request.gradeLevel,
      task: request.task,
      answer: text || (images.length ? '(Antwort steht im Bild – bitte lies sie)' : '(keine Antwort)'),
      maxPoints: request.maxPoints,
      hasImage: images.length > 0,
      ocrUncertain,
    });
    const messages = [
      { role: 'system' as const, content: prompt.system },
      { role: 'user' as const, content: prompt.user, images: images.map((image) => imageMessage(image)) },
    ];
    let result;
    try {
      result = await aiJson<AiCorrection>({ system: prompt.system, user: prompt.user }, { maxTokens: 3000 });
    } catch {
      const response = await aiChat(messages, { maxTokens: 3000 });
      const cleaned = response.text.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      result = { data: JSON.parse(start >= 0 ? cleaned.slice(start, end + 1) : cleaned) as AiCorrection, result: response };
    }
    const normalized = normalizeAiCorrection(result.data, request, mode, text);
    if (images.length) normalized.imageDataUrl = images[0];
    if (ocrUncertain) normalized.uncertain = true;
    if (!normalized.feedback) {
      normalized.feedback = 'Die KI hat eine Bewertung geliefert, aber keine ausführliche Rückmeldung. Bitte Aufgabe und Antwort prüfen.';
    }
    return normalized;
  } catch (error) {
    const fallback = heuristicCorrection({ ...request, answerText: text });
    fallback.uncertain = true;
    fallback.feedback = `**KI-Prüfung fehlgeschlagen** (${error instanceof Error ? stripMarkdown(error.message) : 'unbekannter Fehler'}).\n\n${fallback.feedback}`;
    return fallback;
  }
}
