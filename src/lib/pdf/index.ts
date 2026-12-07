import { jsPDF } from 'jspdf';
import type { GeneratedDocument, GeneratedTask, StudySheetPayload } from '../types';
import { formatDate, sanitizeFilename, stripMarkdown } from '../utils';

const PAGE = { width: 210, height: 297 };
const MARGIN = { top: 22, bottom: 18, left: 17, right: 17 };
const CONTENT_WIDTH = PAGE.width - MARGIN.left - MARGIN.right;
const BOTTOM_LIMIT = PAGE.height - MARGIN.bottom;

const COLORS = {
  ink: [15, 20, 36] as const,
  muted: [100, 110, 130] as const,
  primary: [109, 94, 248] as const,
  primarySoft: [238, 236, 255] as const,
  line: [214, 219, 232] as const,
  soft: [246, 247, 252] as const,
  success: [22, 150, 120] as const,
  white: [255, 255, 255] as const,
};

/** jsPDF core fonts only cover WinAnsi; normalize exotic glyphs. */
export function pdfSafe(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .replace(/[→➞➔]/g, '->')
    .replace(/[≤]/g, '<=')
    .replace(/[≥]/g, '>=')
    .replace(/[≈]/g, 'ca.')
    .replace(/[√]/g, 'Wurzel ')
    .replace(/[×✕✖]/g, 'x')
    .replace(/[−‒]/g, '-')
    .replace(/[–—]/g, '-')
    .replace(/[’‘‚]/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/[•]/g, '-')
    .replace(/[π]/g, 'pi')
    .replace(/[Ω]/g, 'Ohm')
    .replace(/[Δ]/g, 'Delta')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (char) => ({ '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' })[char] ?? '')
    .replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (char) => ({ '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' })[char] ?? '')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .trim();
}

type Doc = jsPDF;

interface PdfMeta {
  kindLabel: string;
  title: string;
  subject: string;
  footerRight: string;
  source: string;
}

function setColor(doc: Doc, color: readonly [number, number, number], target: 'text' | 'fill' | 'draw') {
  if (target === 'text') doc.setTextColor(color[0], color[1], color[2]);
  else if (target === 'fill') doc.setFillColor(color[0], color[1], color[2]);
  else doc.setDrawColor(color[0], color[1], color[2]);
}

function drawHeader(doc: Doc, meta: PdfMeta) {
  const y = 14;
  setColor(doc, COLORS.primary, 'fill');
  doc.roundedRect(MARGIN.left, y - 5, 8, 8, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  setColor(doc, COLORS.white, 'text');
  doc.text('Z', MARGIN.left + 4, y + 0.6, { align: 'center' });
  doc.setFontSize(11);
  setColor(doc, COLORS.ink, 'text');
  doc.text('ZENEX study', MARGIN.left + 11, y + 0.8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  setColor(doc, COLORS.muted, 'text');
  doc.text(meta.kindLabel, PAGE.width - MARGIN.right, y - 1.4, { align: 'right' });
  const shortTitle = meta.title.length > 62 ? `${meta.title.slice(0, 59)}...` : meta.title;
  doc.text(shortTitle, PAGE.width - MARGIN.right, y + 3, { align: 'right' });
  setColor(doc, COLORS.line, 'draw');
  doc.setLineWidth(0.3);
  doc.line(MARGIN.left, 19, PAGE.width - MARGIN.right, 19);
}

function drawFooters(doc: Doc, meta: PdfMeta) {
  const total = doc.getNumberOfPages();
  for (let page = 1; page <= total; page += 1) {
    doc.setPage(page);
    setColor(doc, COLORS.line, 'draw');
    doc.setLineWidth(0.3);
    doc.line(MARGIN.left, PAGE.height - 13, PAGE.width - MARGIN.right, PAGE.height - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    setColor(doc, COLORS.muted, 'text');
    doc.text(`ZENEX study · ${meta.subject || 'Lernmaterial'}`, MARGIN.left, PAGE.height - 8.5);
    doc.text(meta.source, PAGE.width / 2, PAGE.height - 8.5, { align: 'center' });
    doc.text(`Seite ${page} von ${total}`, PAGE.width - MARGIN.right, PAGE.height - 8.5, { align: 'right' });
    doc.text(meta.footerRight.slice(0, 60), MARGIN.left, PAGE.height - 5);
  }
}

function newPage(doc: Doc, meta: PdfMeta, _y: number): number {
  doc.addPage();
  drawHeader(doc, meta);
  return MARGIN.top;
}

function ensureSpace(doc: Doc, meta: PdfMeta, y: number, needed: number): number {
  if (y + needed > BOTTOM_LIMIT) return newPage(doc, meta, y);
  return y;
}

function writeParagraph(
  doc: Doc,
  meta: PdfMeta,
  text: string,
  y: number,
  options: { size?: number; style?: 'normal' | 'bold' | 'italic'; color?: readonly [number, number, number]; indent?: number; lineHeight?: number; after?: number } = {},
): number {
  const size = options.size ?? 9.5;
  doc.setFont('helvetica', options.style ?? 'normal');
  doc.setFontSize(size);
  setColor(doc, options.color ?? COLORS.ink, 'text');
  const width = CONTENT_WIDTH - (options.indent ?? 0);
  const lines = doc.splitTextToSize(pdfSafe(stripMarkdown(text)), width) as string[];
  const lineHeight = options.lineHeight ?? size * 0.5;
  for (const line of lines) {
    y = ensureSpace(doc, meta, y, lineHeight + 2);
    doc.text(line, MARGIN.left + (options.indent ?? 0), y);
    y += lineHeight;
  }
  return y + (options.after ?? 0);
}

function writeBullets(doc: Doc, meta: PdfMeta, items: string[], y: number, options: { size?: number; indent?: number } = {}): number {
  const size = options.size ?? 9.3;
  const indent = options.indent ?? 4;
  for (const item of items) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    setColor(doc, COLORS.ink, 'text');
    const lines = doc.splitTextToSize(pdfSafe(stripMarkdown(item)), CONTENT_WIDTH - indent - 4) as string[];
    y = ensureSpace(doc, meta, y, lines.length * (size * 0.5) + 2);
    doc.text('-', MARGIN.left + indent, y);
    for (const line of lines) {
      y = ensureSpace(doc, meta, y, size * 0.5 + 2);
      doc.text(line, MARGIN.left + indent + 4, y);
      y += size * 0.5;
    }
    y += 1.2;
  }
  return y;
}

function drawTable(
  doc: Doc,
  meta: PdfMeta,
  table: { headers: string[]; rows: string[][] },
  y: number,
  options: { fillRows?: boolean; compact?: boolean } = {},
): number {
  if (!table.headers.length) return y;
  const cols = table.headers.length;
  const colWidth = CONTENT_WIDTH / cols;
  const fontSize = options.compact ? 8 : 8.8;
  const padding = 2;
  const lineHeight = fontSize * 0.48;

  const drawRow = (cells: string[], header: boolean) => {
    doc.setFont('helvetica', header ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    const wrapped = cells.map((cell) => doc.splitTextToSize(pdfSafe(stripMarkdown(cell)), colWidth - padding * 2) as string[]);
    const height = Math.max(...wrapped.map((lines) => lines.length), 1) * lineHeight + padding * 2;
    y = ensureSpace(doc, meta, y, height + 2);
    if (header) {
      setColor(doc, COLORS.primarySoft, 'fill');
      doc.rect(MARGIN.left, y, CONTENT_WIDTH, height, 'F');
    }
    setColor(doc, COLORS.line, 'draw');
    doc.setLineWidth(0.2);
    for (let col = 0; col < cols; col += 1) {
      doc.rect(MARGIN.left + col * colWidth, y, colWidth, height);
      const lines = wrapped[col] ?? [''];
      setColor(doc, COLORS.ink, 'text');
      lines.forEach((line, index) => {
        doc.text(line, MARGIN.left + col * colWidth + padding, y + padding + lineHeight * (index + 0.8));
      });
    }
    y += height;
  };

  drawRow(table.headers, true);
  for (const row of table.rows) {
    drawRow(row, false);
  }
  return y + 3;
}

function answerLines(doc: Doc, meta: PdfMeta, y: number, count: number): number {
  const lines = Math.min(Math.max(count, 1), 14);
  if (y + lines * 8 > BOTTOM_LIMIT) {
    y = newPage(doc, meta, y);
  }
  setColor(doc, COLORS.line, 'draw');
  doc.setLineWidth(0.2);
  for (let index = 0; index < lines; index += 1) {
    if (y > BOTTOM_LIMIT - 8) y = newPage(doc, meta, y);
    doc.line(MARGIN.left, y + 4, PAGE.width - MARGIN.right, y + 4);
    y += 8;
  }
  return y + 2;
}

function answerBox(doc: Doc, meta: PdfMeta, y: number, height = 32): number {
  y = ensureSpace(doc, meta, y, height + 3);
  setColor(doc, COLORS.line, 'draw');
  doc.setLineWidth(0.25);
  doc.roundedRect(MARGIN.left, y, CONTENT_WIDTH, height, 2, 2);
  return y + height + 4;
}

function taskBlock(doc: Doc, meta: PdfMeta, task: GeneratedTask, index: number, y: number): number {
  const startSpace = 34;
  y = ensureSpace(doc, meta, y, startSpace);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  setColor(doc, COLORS.primary, 'text');
  doc.text(`Aufgabe ${index + 1}`, MARGIN.left, y);
  doc.text(`${task.points} ${task.points === 1 ? 'Punkt' : 'Punkte'}`, PAGE.width - MARGIN.right, y, { align: 'right' });
  setColor(doc, COLORS.ink, 'text');
  y += 5.5;

  y = writeParagraph(doc, meta, task.prompt, y, { size: 10, lineHeight: 4.9, after: 2 });

  if (task.material) {
    const materialLines = doc.splitTextToSize(pdfSafe(task.material), CONTENT_WIDTH - 8) as string[];
    const boxHeight = materialLines.length * 4.2 + 6;
    y = ensureSpace(doc, meta, y, boxHeight + 3);
    setColor(doc, COLORS.soft, 'fill');
    doc.roundedRect(MARGIN.left, y, CONTENT_WIDTH, boxHeight, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    setColor(doc, COLORS.ink, 'text');
    let materialY = y + 5;
    for (const line of materialLines) {
      doc.text(line, MARGIN.left + 4, materialY);
      materialY += 4.2;
    }
    y += boxHeight + 3;
  }

  if (task.options?.length) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.6);
    task.options.forEach((option, optionIndex) => {
      y = ensureSpace(doc, meta, y, 6);
      setColor(doc, COLORS.line, 'draw');
      doc.setLineWidth(0.25);
      doc.circle(MARGIN.left + 2, y - 1.2, 1.7);
      setColor(doc, COLORS.ink, 'text');
      const label = String.fromCharCode(65 + optionIndex);
      const lines = doc.splitTextToSize(pdfSafe(`${label}) ${option}`), CONTENT_WIDTH - 10) as string[];
      lines.forEach((line, lineIndex) => {
        if (lineIndex > 0) y = ensureSpace(doc, meta, y, 5);
        doc.text(line, MARGIN.left + 7, y);
        if (lineIndex < lines.length - 1) y += 4.6;
      });
      y += 6;
    });
    y += 1;
  }

  if (task.answerSpace === 'lines') {
    y = answerLines(doc, meta, y, task.lines ?? 4);
  } else if (task.answerSpace === 'box') {
    y = answerBox(doc, meta, y, 30);
  } else if (task.answerSpace === 'table' || task.table) {
    const rows = task.table?.rows?.length ? task.table.rows : Array.from({ length: 4 }, () => Array.from({ length: task.table?.headers?.length ?? 3 }, () => ''));
    y = drawTable(doc, meta, { headers: task.table?.headers ?? ['Antwort'], rows }, y);
  }
  return y + 4;
}

function metaFor(doc: GeneratedDocument): PdfMeta {
  const kindLabel = doc.kind === 'exam' ? 'Klassenarbeit' : doc.kind === 'worksheet' ? 'Arbeitsblatt' : 'Lernzettel';
  const title = doc.exam?.title ?? doc.worksheet?.title ?? doc.studysheet?.title ?? doc.title;
  const source = doc.source === 'ai' ? 'KI-generiert · vor Einsatz prüfen' : 'Offline-Modus · vorlagenbasiert';
  return {
    kindLabel,
    title,
    subject: doc.subject,
    footerRight: `${kindLabel} · ${doc.gradeLevel}`,
    source,
  };
}

function coverPage(doc: Doc, meta: PdfMeta, document: GeneratedDocument, y: number): number {
  const exam = document.exam;
  if (!exam) return y;
  y += 6;
  setColor(doc, COLORS.primary, 'text');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(21);
  const titleLines = doc.splitTextToSize(pdfSafe(exam.title), CONTENT_WIDTH - 10) as string[];
  titleLines.forEach((line) => {
    doc.text(line, MARGIN.left, y);
    y += 9;
  });
  y += 2;
  setColor(doc, COLORS.muted, 'text');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${exam.subject} · ${exam.gradeLevel} · ${exam.schoolType}`, MARGIN.left, y);
  y += 12;

  setColor(doc, COLORS.soft, 'fill');
  doc.roundedRect(MARGIN.left, y, CONTENT_WIDTH, 26, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  setColor(doc, COLORS.ink, 'text');
  doc.text('Name:', MARGIN.left + 6, y + 10);
  doc.text('Datum:', MARGIN.left + 6, y + 19);
  doc.text('Klasse:', MARGIN.left + 105, y + 10);
  doc.text('Bearbeitungszeit:', MARGIN.left + 105, y + 19);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('________________________________', MARGIN.left + 20, y + 10);
  doc.text('____________________', MARGIN.left + 120, y + 10);
  doc.text('________________________________', MARGIN.left + 20, y + 19);
  doc.text(`${exam.durationMinutes} Minuten`, MARGIN.left + 142, y + 19);
  y += 34;

  doc.setDrawColor(COLORS.primary[0], COLORS.primary[1], COLORS.primary[2]);
  doc.setLineWidth(0.8);
  doc.line(MARGIN.left, y, MARGIN.left + 32, y);
  y += 8;

  y = writeParagraph(doc, meta, `Gesamtpunktzahl: ${exam.totalPoints} Punkte`, y, { size: 11, style: 'bold', after: 3 });
  y = writeParagraph(doc, meta, 'Hinweise zur Bearbeitung', y, { size: 10, style: 'bold', after: 1.5 });
  y = writeParagraph(doc, meta, exam.instructions, y, { size: 9.3, after: 4 });
  if (exam.notes) {
    y = writeParagraph(doc, meta, `Hinweis: ${exam.notes}`, y, { size: 8, style: 'italic', color: COLORS.muted, after: 3 });
  }

  y = writeParagraph(doc, meta, 'Bewertungsraster', y, { size: 10, style: 'bold', after: 2 });
  y = drawTable(
    doc,
    meta,
    {
      headers: ['Note', ...exam.gradingScale.map((entry) => entry.grade)],
      rows: [['ab Prozent', ...exam.gradingScale.map((entry) => `${entry.minPercent} %`)]],
    },
    y,
    { compact: true },
  );
  y += 4;
  y = writeParagraph(doc, meta, 'Viel Erfolg!', y, { size: 11, style: 'italic', color: COLORS.primary, after: 2 });
  return y;
}

function solutionsSection(doc: Doc, meta: PdfMeta, document: GeneratedDocument): void {
  const tasks: GeneratedTask[] = [];
  if (document.exam) tasks.push(...document.exam.sections.flatMap((section) => section.tasks));
  if (document.worksheet) tasks.push(...document.worksheet.sections.flatMap((section) => section.tasks));
  if (!tasks.length) return;
  doc.addPage();
  drawHeader(doc, meta);
  let y = MARGIN.top + 4;
  setColor(doc, COLORS.primary, 'text');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Lösungen und Erwartungshorizont', MARGIN.left, y);
  y += 10;
  y = writeParagraph(doc, meta, 'Hinweis: Die Musterlösungen sind eine Lernhilfe. Die Bewertung durch eine Lehrkraft kann abweichen.', y, {
    size: 8.5,
    style: 'italic',
    color: COLORS.muted,
    after: 4,
  });

  for (const task of tasks) {
    y = ensureSpace(doc, meta, y, 38);
    setColor(doc, COLORS.primary, 'text');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(`${task.id} · ${task.points} ${task.points === 1 ? 'Punkt' : 'Punkte'}`, MARGIN.left, y);
    y += 5.2;
    y = writeBullets(doc, meta, [`Lösung: ${task.solution}`], y, { size: 9.3 });
    if (task.rubric.length) {
      y = writeParagraph(doc, meta, 'Erwartungshorizont:', y, { size: 8.8, style: 'bold', color: COLORS.muted, after: 1 });
      y = writeBullets(doc, meta, task.rubric, y, { size: 8.6, indent: 6 });
    }
    y += 4;
    setColor(doc, COLORS.line, 'draw');
    doc.setLineWidth(0.2);
    doc.line(MARGIN.left, y - 1.5, PAGE.width - MARGIN.right, y - 1.5);
    y += 2;
  }
}

function renderExamBody(doc: Doc, meta: PdfMeta, document: GeneratedDocument): void {
  let y = coverPage(doc, meta, document, MARGIN.top);
  if (!document.exam) return;
  for (const section of document.exam.sections) {
    y = ensureSpace(doc, meta, y, 24);
    y += 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    setColor(doc, COLORS.ink, 'text');
    doc.text(pdfSafe(section.title), MARGIN.left, y);
    y += 5;
    if (section.description) {
      y = writeParagraph(doc, meta, section.description, y, { size: 9, color: COLORS.muted, after: 3 });
    }
    for (const task of section.tasks) {
      y = taskBlock(doc, meta, task, document.exam.sections.flatMap((s) => s.tasks).indexOf(task), y);
    }
  }
  solutionsSection(doc, meta, document);
}

function renderWorksheetBody(doc: Doc, meta: PdfMeta, document: GeneratedDocument): void {
  if (!document.worksheet) return;
  let y = MARGIN.top + 3;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  setColor(doc, COLORS.primary, 'text');
  const titleLines = doc.splitTextToSize(pdfSafe(document.worksheet.title), CONTENT_WIDTH) as string[];
  titleLines.forEach((line) => {
    doc.text(line, MARGIN.left, y);
    y += 8;
  });
  y += 2;
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  setColor(doc, COLORS.muted, 'text');
  doc.text(`${document.worksheet.subject} · ${document.worksheet.gradeLevel} · Schwierigkeit: ${document.worksheet.difficulty}`, MARGIN.left, y);
  y += 10;
  if (document.worksheet.intro) y = writeParagraph(doc, meta, document.worksheet.intro, y, { size: 9.5, after: 2 });
  y = writeParagraph(doc, meta, 'Name: ______________________________   Datum: ______________', y, { size: 9, color: COLORS.muted, after: 5 });
  setColor(doc, COLORS.line, 'draw');
  doc.setLineWidth(0.4);
  doc.line(MARGIN.left, y, PAGE.width - MARGIN.right, y);
  y += 6;

  let counter = 0;
  for (const section of document.worksheet.sections) {
    y = ensureSpace(doc, meta, y, 20);
    if (section.title) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11.5);
      setColor(doc, COLORS.ink, 'text');
      doc.text(pdfSafe(section.title), MARGIN.left, y);
      y += 5;
    }
    if (section.description) y = writeParagraph(doc, meta, section.description, y, { size: 8.8, color: COLORS.muted, after: 2 });
    for (const task of section.tasks) {
      y = taskBlock(doc, meta, task, counter, y);
      counter += 1;
    }
  }
  solutionsSection(doc, meta, document);
}

function renderStudySheet(doc: Doc, meta: PdfMeta, document: GeneratedDocument): void {
  const sheet: StudySheetPayload | undefined = document.studysheet;
  if (!sheet) return;
  let y = MARGIN.top + 3;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  setColor(doc, COLORS.primary, 'text');
  const lines = doc.splitTextToSize(pdfSafe(sheet.title), CONTENT_WIDTH) as string[];
  lines.forEach((line) => {
    doc.text(line, MARGIN.left, y);
    y += 8.5;
  });
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  setColor(doc, COLORS.muted, 'text');
  doc.text(`${sheet.subject} · ${sheet.gradeLevel}`, MARGIN.left, y);
  y += 10;
  if (sheet.overview) {
    setColor(doc, COLORS.soft, 'fill');
    const overviewLines = doc.splitTextToSize(pdfSafe(sheet.overview), CONTENT_WIDTH - 10) as string[];
    const boxHeight = overviewLines.length * 4.5 + 8;
    doc.roundedRect(MARGIN.left, y, CONTENT_WIDTH, boxHeight, 2, 2, 'F');
    setColor(doc, COLORS.ink, 'text');
    doc.setFontSize(9.5);
    let overviewY = y + 6;
    for (const line of overviewLines) {
      doc.text(line, MARGIN.left + 5, overviewY);
      overviewY += 4.5;
    }
    y += boxHeight + 8;
  }

  let sectionIndex = 1;
  for (const section of sheet.sections) {
    y = ensureSpace(doc, meta, y, 30);
    setColor(doc, COLORS.primary, 'fill');
    doc.roundedRect(MARGIN.left, y - 4.5, 7, 7, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    setColor(doc, COLORS.white, 'text');
    doc.text(String(sectionIndex), MARGIN.left + 3.5, y + 0.4, { align: 'center' });
    doc.setFontSize(13);
    setColor(doc, COLORS.ink, 'text');
    doc.text(pdfSafe(section.heading), MARGIN.left + 10, y);
    y += 7;
    if (section.content) y = writeParagraph(doc, meta, section.content, y, { size: 9.5, after: 2 });
    if (section.bullets.length) y = writeBullets(doc, meta, section.bullets, y, { size: 9.2 });
    if (section.formulas?.length) {
      y = drawTable(
        doc,
        meta,
        { headers: ['Begriff', 'Formel / Regel', 'Hinweis'], rows: section.formulas.map((formula) => [formula.term, formula.formula, formula.note ?? '']) },
        y,
        { compact: true },
      );
    }
    for (const example of section.examples ?? []) {
      y = ensureSpace(doc, meta, y, 18);
      y = writeParagraph(doc, meta, `Beispiel: ${example.title}`, y, { size: 9.2, style: 'bold', color: COLORS.primary, after: 1 });
      example.steps.forEach((step, index) => {
        y = writeParagraph(doc, meta, `${index + 1}. ${step}`, y, { size: 9, indent: 4, after: 0.5 });
      });
      y += 2;
    }
    if (section.mnemonic) {
      y = ensureSpace(doc, meta, y, 12);
      setColor(doc, COLORS.soft, 'fill');
      const mnemonicLines = doc.splitTextToSize(pdfSafe(`Merkhilfe: ${section.mnemonic}`), CONTENT_WIDTH - 8) as string[];
      const height = mnemonicLines.length * 4.2 + 6;
      doc.roundedRect(MARGIN.left, y, CONTENT_WIDTH, height, 1.5, 1.5, 'F');
      setColor(doc, COLORS.ink, 'text');
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      let mnemonicY = y + 5;
      for (const line of mnemonicLines) {
        doc.text(line, MARGIN.left + 4, mnemonicY);
        mnemonicY += 4.2;
      }
      y += height + 4;
    }
    y += 4;
    sectionIndex += 1;
  }

  if (sheet.keyTerms.length) {
    y = ensureSpace(doc, meta, y, 30);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    setColor(doc, COLORS.ink, 'text');
    doc.text('Begriffe und Definitionen', MARGIN.left, y);
    y += 6;
    y = drawTable(doc, meta, { headers: ['Begriff', 'Definition'], rows: sheet.keyTerms.map((term) => [term.term, term.definition]) }, y, { compact: true });
  }

  if (sheet.selfCheck.length) {
    y = ensureSpace(doc, meta, y, 30);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    setColor(doc, COLORS.ink, 'text');
    doc.text('Selbstkontrolle', MARGIN.left, y);
    y += 7;
    sheet.selfCheck.forEach((item, index) => {
      y = writeParagraph(doc, meta, `${index + 1}. ${item.question}`, y, { size: 9.3, style: 'bold', after: 1 });
      y = writeParagraph(doc, meta, `Antwort: ${item.answer}`, y, { size: 8.8, color: COLORS.muted, indent: 5, after: 3 });
    });
  }
}

export function buildPdf(document: GeneratedDocument): jsPDF {
  const meta = metaFor(document);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  doc.setProperties({
    title: meta.title,
    subject: `${meta.kindLabel} · ${document.subject} · ${document.gradeLevel}`,
    author: 'ZENEX study',
    creator: 'ZENEX study',
    keywords: `${meta.kindLabel}, ${document.subject}, ${document.gradeLevel}, ZENEX study`,
  });
  drawHeader(doc, meta);
  if (document.kind === 'exam') renderExamBody(doc, meta, document);
  else if (document.kind === 'worksheet') renderWorksheetBody(doc, meta, document);
  else renderStudySheet(doc, meta, document);
  drawFooters(doc, meta);
  return doc;
}

export function pdfBlob(document: GeneratedDocument): Blob {
  return buildPdf(document).output('blob');
}

export function pdfFileName(document: GeneratedDocument): string {
  const type = document.kind === 'exam' ? 'Klassenarbeit' : document.kind === 'worksheet' ? 'Arbeitsblatt' : 'Lernzettel';
  const rawTitle = document.exam?.title ?? document.worksheet?.title ?? document.studysheet?.title ?? document.title;
  const title = rawTitle.replace(new RegExp(`^${type}\\s*[:–-]?\\s*`, 'i'), '').trim() || rawTitle.trim();
  return sanitizeFilename(`ZENEX-${type}-${title}-${formatDate(document.createdAt, { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\./g, '-')}`) + '.pdf';
}

export async function previewPdfPages(blob: Blob, scale = 1.4): Promise<string[]> {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const data = new Uint8Array(await blob.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const pages: string[] = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const context = canvas.getContext('2d');
    if (!context) continue;
    await page.render({ canvas, canvasContext: context, viewport }).promise;
    pages.push(canvas.toDataURL('image/jpeg', 0.86));
  }
  return pages;
}

/** Fallback for environments without a usable pdfjs worker (e.g. unit tests). */
async function countPagesFromBinary(blob: Blob): Promise<number> {
  const text = new TextDecoder('latin1').decode(new Uint8Array(await blob.arrayBuffer()));
  const pages = text.match(/\/Type\s*\/Page\b/g);
  return pages?.length ?? 1;
}

export async function pdfPageCount(blob: Blob): Promise<number> {
  try {
    const pdfjs = await import('pdfjs-dist');
    const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    const data = new Uint8Array(await blob.arrayBuffer());
    const pdf = await pdfjs.getDocument({ data }).promise;
    return pdf.numPages;
  } catch (error) {
    // In Node/jsdom the Vite worker URL is not resolvable. The binary still
    // contains the page objects, so a structural count keeps the check usable.
    try {
      return await countPagesFromBinary(blob);
    } catch {
      throw error;
    }
  }
}
