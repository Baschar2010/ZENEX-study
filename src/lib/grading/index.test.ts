import { beforeEach, describe, expect, it } from 'vitest';
import { checkSolution } from './index';
import { useSettings, defaultSettings } from '../../store/settings';

const request = {
  title: 'Kraft berechnen',
  subject: 'Physik',
  gradeLevel: 'Klasse 9',
  task: 'Berechne die Kraft.',
  answerText: '',
  maxPoints: 10,
};

describe('offline solution checking', () => {
  beforeEach(() => {
    useSettings.setState({ ...defaultSettings, ai: { ...defaultSettings.ai, provider: 'offline', hasKey: false } });
  });

  it('refuses to invent a grade without a reference solution', async () => {
    const result = await checkSolution({ ...request, answerText: 'Ich weiß es nicht.' });
    expect(result.source).toBe('heuristic');
    expect(result.verdict).toBe('unklar');
    expect(result.uncertain).toBe(true);
    expect(result.score).toBe(0);
    expect(result.feedback).toContain('ohne KI');
  });

  it('matches numbers and keywords against a reference solution', async () => {
    const result = await checkSolution({
      ...request,
      answerText: 'Die Kraft beträgt 10 N, weil Masse mal Beschleunigung gilt.',
      solution: 'Kraft = Masse mal Beschleunigung, Ergebnis 10 N.',
    });
    expect(result.verdict).toBe('richtig');
    expect(result.score).toBeGreaterThan(0);
    expect(result.uncertain).toBe(true);
    expect(result.criteria.length).toBeGreaterThan(0);
    expect(result.feedback).toContain('Offline-Abgleich');
  });

  it('marks a clearly wrong answer as incorrect', async () => {
    const result = await checkSolution({
      ...request,
      answerText: 'Keine Ahnung, irgendwas mit Strom.',
      solution: 'Kraft = Masse mal Beschleunigung, Ergebnis 10 N.',
    });
    expect(result.verdict).toBe('falsch');
    expect(result.score).toBe(0);
  });

  it('never grades images offline and flags handwriting as uncertain', async () => {
    const file = new File(['fake-image'], 'loesung.png', { type: 'image/png' });
    const result = await checkSolution({ ...request, answerText: '', files: [file] });
    expect(result.mode).toBe('image');
    expect(result.verdict).toBe('unklar');
    expect(result.uncertain).toBe(true);
    expect(result.score).toBe(0);
    expect(result.feedback).toContain('keine Handschrift');
    expect(result.criteria.some((criterion) => criterion.label.includes('Handschrift'))).toBe(true);
  });
});
