import { describe, expect, it } from 'vitest';
import {
  addDays,
  countWords,
  extensionOf,
  formatBytes,
  formatMinutes,
  gradeFromPercent,
  normalizeText,
  percent,
  sanitizeFilename,
  titleFromFilename,
  extractJson,
  stripCodeFences,
} from './utils';

describe('formatting helpers', () => {
  it('formats bytes and minutes for the UI', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(formatMinutes(25)).toBe('25 Min.');
    expect(formatMinutes(60)).toBe('1 Std.');
    expect(formatMinutes(95)).toBe('1 Std. 35 Min.');
  });

  it('computes percentages safely', () => {
    expect(percent(5, 10)).toBe(50);
    expect(percent(10, 0)).toBe(0);
    expect(percent(12, 10)).toBe(100);
    expect(percent(-3, 10)).toBe(0);
  });

  it('maps percentages to German school grades', () => {
    expect(gradeFromPercent(95)).toBe('1');
    expect(gradeFromPercent(81)).toBe('2');
    expect(gradeFromPercent(70)).toBe('3');
    expect(gradeFromPercent(50)).toBe('4');
    expect(gradeFromPercent(30)).toBe('5');
    expect(gradeFromPercent(29)).toBe('6');
  });
});

describe('text helpers', () => {
  it('normalizes umlauts, punctuation and whitespace', () => {
    expect(normalizeText('  Größe & Kräfte! ')).toBe('groesse kraefte');
    expect(normalizeText('Straße')).toBe('strasse');
    expect(normalizeText('ÄÖÜ')).toBe('aeoeue');
    expect(normalizeText('a   b\n c')).toBe('a b c');
  });

  it('counts words and derives file metadata', () => {
    expect(countWords('  eins zwei  drei ')).toBe(3);
    expect(countWords('')).toBe(0);
    expect(extensionOf('Arbeitsblatt.PDF')).toBe('pdf');
    expect(extensionOf('ohne-endung')).toBe('');
    expect(titleFromFilename('Meine_Klassenarbeit-2026.pdf')).toBe('Meine Klassenarbeit 2026');
    expect(sanitizeFilename('a/b:c*?"<>|.pdf')).toBe('a-b-c-.pdf');
    expect(sanitizeFilename('   ')).toBe('zenex-dokument');
  });

  it('adds days without breaking ISO output', () => {
    expect(addDays('2026-01-01', 10)).toBe('2026-01-11');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('JSON helpers', () => {
  it('strips markdown fences and extracts JSON objects', () => {
    const raw = 'Hier ist das Ergebnis:\n```json\n{"a":1,"b":[2,3]}\n```\nDanke.';
    expect(stripCodeFences(raw)).toBe('{"a":1,"b":[2,3]}');
    expect(extractJson<{ a: number }>(raw)).toEqual({ a: 1, b: [2, 3] });
  });

  it('returns null instead of throwing for invalid JSON', () => {
    expect(extractJson('kein json')).toBeNull();
    expect(extractJson('{kaputt}')).toBeNull();
  });
});
