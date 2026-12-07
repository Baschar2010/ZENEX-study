import { beforeAll, describe, expect, it } from 'vitest';
import { generateExam, generateStudySheet, generateWorksheet } from '../generators';
import type { GenerateParams } from '../generators';
import { buildPdf, pdfBlob, pdfFileName, pdfPageCount, pdfSafe } from './index';
import { useSettings, defaultSettings } from '../../store/settings';
import type { GeneratedDocument } from '../types';

const params: GenerateParams = {
  subject: 'Mathematik',
  gradeLevel: 'Klasse 9',
  schoolType: 'Gymnasium',
  topics: 'Bruchrechnung',
  difficulty: 'mittel',
  taskCount: 6,
  durationMinutes: 45,
  documentIds: [],
};

let exam: GeneratedDocument;
let worksheet: GeneratedDocument;
let sheet: GeneratedDocument;

beforeAll(async () => {
  useSettings.setState({ ...defaultSettings, ai: { ...defaultSettings.ai, provider: 'offline', hasKey: false } });
  exam = (await generateExam(params)).doc;
  worksheet = (await generateWorksheet(params)).doc;
  sheet = (await generateStudySheet(params)).doc;
});

describe('pdfSafe', () => {
  it('normalizes glyphs that Helvetica cannot render', () => {
    expect(pdfSafe('a → b ≤ c ≥ d')).toBe('a -> b <= c >= d');
    expect(pdfSafe('x² + y³')).toBe('x2 + y3');
    expect(pdfSafe('π ≈ 3,14')).toBe('pi ca. 3,14');
    expect(pdfSafe('— Test „Zitat“')).toBe('- Test "Zitat"');
    expect(pdfSafe('🚀 Größe')).toBe('Größe');
  });
});

describe('PDF generation', () => {
  it('creates a real PDF binary for an exam', async () => {
    const blob = pdfBlob(exam);
    expect(blob.type).toBe('application/pdf');
    expect(blob.size).toBeGreaterThan(1000);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const header = new TextDecoder().decode(bytes.slice(0, 5));
    expect(header).toBe('%PDF-');
  });

  it('opens the generated PDF with a PDF parser and counts pages', async () => {
    const blob = pdfBlob(exam);
    const pages = await pdfPageCount(blob);
    expect(pages).toBeGreaterThanOrEqual(2);
  }, 30_000);

  it('produces separate pages for worksheet solutions', async () => {
    const blob = pdfBlob(worksheet);
    const pages = await pdfPageCount(blob);
    expect(pages).toBeGreaterThanOrEqual(2);
  }, 30_000);

  it('renders study sheets and exposes document metadata', async () => {
    const doc = buildPdf(sheet);
    expect(doc.internal.pages.length).toBeGreaterThan(1);
    expect(pdfFileName(exam)).toMatch(/^ZENEX-Klassenarbeit-.*\.pdf$/);
    expect(pdfFileName(worksheet)).toMatch(/^ZENEX-Arbeitsblatt-.*\.pdf$/);
    expect(pdfFileName(sheet)).toMatch(/^ZENEX-Lernzettel-.*\.pdf$/);
  });

  it('does not repeat the document type in the file name', () => {
    if (!exam.exam) throw new Error('exam fixture missing');
    const withType: GeneratedDocument = { ...exam, exam: { ...exam.exam, title: 'Klassenarbeit: Bruchrechnung' } };
    const plain: GeneratedDocument = { ...exam, exam: { ...exam.exam, title: 'Bruchrechnung' } };
    expect(pdfFileName(withType)).toBe(pdfFileName(plain));
    expect(pdfFileName(withType)).not.toMatch(/Klassenarbeit-Klassenarbeit/);
  });
});
