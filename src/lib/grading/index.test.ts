import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkSolution } from './index';
import { useSettings, defaultSettings } from '../../store/settings';
import { clearSessionKeys, saveApiKey } from '../crypto';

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
    clearSessionKeys();
    useSettings.setState({ ...defaultSettings, ai: { ...defaultSettings.ai, provider: 'offline', hasKey: false } });
  });

  afterEach(() => { vi.unstubAllGlobals(); clearSessionKeys(); });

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

  it('sends an uploaded answer image to the connected provider before grading it', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: JSON.stringify({ score: 8, maxScore: 10, verdict: 'richtig', feedback: 'Rechenweg ist nachvollziehbar.', criteria: [], improvements: [] }) } }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetch);
    await saveApiKey('openai', 'test-key', false);
    useSettings.setState({ ...defaultSettings, ai: { ...defaultSettings.ai, provider: 'openai', hasKey: true } });
    const file = new File(['image'], 'antwort.png', { type: 'image/png' });
    const result = await checkSolution({ ...request, task: 'Berechne 2 + 2.', answerText: '', files: [file] });

    expect(fetch).toHaveBeenCalledTimes(1);
    const sent = JSON.parse(fetch.mock.calls[0]![1].body);
    expect(sent.messages[1].content.some((part: { type: string }) => part.type === 'image_url')).toBe(true);
    expect(result.mode).toBe('image');
    expect(result.source).toBe('ai');
    expect(result.uncertain).toBe(true);
    expect(result.score).toBe(8);
  });
});
