import { describe, expect, it } from 'vitest';
import { heuristicAnalysis, isSupportedFile, SUPPORTED_EXTENSIONS, suggestTopics } from './index';

describe('document support', () => {
  it('accepts the documented file types case-insensitively', () => {
    expect(SUPPORTED_EXTENSIONS).toEqual(['pdf', 'jpg', 'jpeg', 'png', 'txt', 'docx']);
    for (const ext of ['PDF', 'Jpg', 'jpeg', 'PNG', 'txt', 'Docx']) {
      const file = new File(['x'], `test.${ext}`, { type: 'application/octet-stream' });
      expect(isSupportedFile(file), ext).toBe(true);
    }
  });

  it('rejects unsupported formats', () => {
    expect(isSupportedFile(new File(['x'], 'setup.exe'))).toBe(false);
    expect(isSupportedFile(new File(['x'], 'archive.zip'))).toBe(false);
    expect(isSupportedFile(new File(['x'], 'ohne-endung'))).toBe(false);
  });
});

describe('heuristic analysis', () => {
  it('recognizes subject, task types and structure from text', () => {
    const analysis = heuristicAnalysis({
      name: 'Klassenarbeit_Mathe.pdf',
      gradeLevel: 'Klasse 9',
      text: [
        'Klassenarbeit Mathematik – Lineare Funktionen',
        'Aufgabe 1: Berechne die Steigung der Geraden durch die Punkte A(1|2) und B(4|8).',
        'Aufgabe 2: Bestimme die Funktionsgleichung.',
        'Erwartungshorizont: m = 2, y = 2x.',
      ].join('\n'),
    });
    expect(analysis.subject).toBe('Mathematik');
    expect(analysis.taskTypes).toContain('Rechenaufgabe');
    expect(analysis.structure).toContain('Nummerierte Aufgaben');
    expect(analysis.structure).toContain('Lösungsteil');
    expect(analysis.source).toBe('heuristic');
    expect(analysis.confidence).toBeGreaterThan(0.25);
    expect(analysis.confidence).toBeLessThanOrEqual(0.72);
    expect(analysis.summary.length).toBeGreaterThan(10);
  });

  it('is honest about missing text instead of inventing content', () => {
    const analysis = heuristicAnalysis({ name: 'scan.jpg', text: '', gradeLevel: 'Klasse 7' });
    expect(analysis.taskTypes).toEqual(['Unklar (kein Text erkannt)']);
    expect(analysis.summary).toContain('Kein eingebetteter Text');
    expect(analysis.gradeLevel).toBe('Klasse 7');
    expect(analysis.confidence).toBeLessThan(0.4);
  });
});

describe('suggestTopics', () => {
  it('suggests curated topics from the knowledge base', () => {
    const topics = suggestTopics('Bruchrechnung mit Brüchen und Nenner erweitern', 'Mathematik', 3);
    expect(topics.length).toBeGreaterThan(0);
    expect(topics.some((topic) => /Bruch/i.test(topic))).toBe(true);
  });
});
