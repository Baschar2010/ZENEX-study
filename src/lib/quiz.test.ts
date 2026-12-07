import { describe, expect, it } from 'vitest';
import { evaluateAnswer, scoreAttempt } from './quiz';
import type { Quiz, QuizQuestion } from './types';

function question(overrides: Partial<QuizQuestion> = {}): QuizQuestion {
  return {
    id: 'q1',
    type: 'short-answer',
    prompt: 'Nenne die Einheit der Kraft.',
    answer: 'Newton',
    explanation: 'Kraft wird in Newton gemessen.',
    points: 2,
    difficulty: 'leicht',
    topic: 'Mechanik',
    ...overrides,
  };
}

describe('evaluateAnswer', () => {
  it('accepts an exact multiple-choice answer', () => {
    const result = evaluateAnswer(question({ type: 'multiple-choice', answer: 'B' }), 'b');
    expect(result.correct).toBe(true);
    expect(result.ratio).toBe(1);
  });

  it('rejects a wrong true/false answer', () => {
    const result = evaluateAnswer(question({ type: 'true-false', answer: 'wahr' }), 'falsch');
    expect(result.correct).toBe(false);
    expect(result.ratio).toBe(0);
  });

  it('accepts numeric answers within one percent tolerance', () => {
    const calc = question({ type: 'calculation', answer: '9,81' });
    expect(evaluateAnswer(calc, '9.8').correct).toBe(true);
    expect(evaluateAnswer(calc, '9.81 m/s²').correct).toBe(true);
    expect(evaluateAnswer(calc, '10').correct).toBe(false);
  });

  it('understands fractions and percentages as numbers', () => {
    const fraction = question({ type: 'calculation', answer: '1/4' });
    expect(evaluateAnswer(fraction, '0,25').correct).toBe(true);
    const percentage = question({ type: 'calculation', answer: '25%' });
    expect(evaluateAnswer(percentage, '0.25').correct).toBe(true);
  });

  it('matches a solution that contains several equivalent fractions', () => {
    const answer = question({ type: 'calculation', answer: '6/15 = 2/5.' });
    expect(evaluateAnswer(answer, '0,4').correct).toBe(true);
    expect(evaluateAnswer(answer, '6/15').correct).toBe(true);
    const explained = question({ type: 'calculation', answer: '3/4 (Teilen durch 2).' });
    expect(evaluateAnswer(explained, 'Zähler und Nenner durch 2 teilen, also 3/4.').correct).toBe(true);
  });

  it('normalizes umlauts and casing for short answers', () => {
    const answer = question({ answer: 'Beschleunigung' });
    expect(evaluateAnswer(answer, '  BESCHLEUNIGUNG ').correct).toBe(true);
    const umlaut = question({ answer: 'Kräfte' });
    expect(evaluateAnswer(umlaut, 'kraefte').correct).toBe(true);
  });

  it('accepts a longer response that contains the expected answer', () => {
    const answer = question({ answer: 'Newton' });
    expect(evaluateAnswer(answer, 'Die Einheit ist Newton').correct).toBe(true);
  });

  it('requires most content words for multi-word answers', () => {
    const answer = question({ answer: 'Masse mal Beschleunigung' });
    expect(evaluateAnswer(answer, 'Kraft ist Masse mal Beschleunigung').correct).toBe(true);
    expect(evaluateAnswer(answer, 'Masse').correct).toBe(false);
  });

  it('rejects empty responses', () => {
    const result = evaluateAnswer(question(), '   ');
    expect(result.correct).toBe(false);
    expect(result.expected).toBe('Newton');
  });
});

describe('scoreAttempt', () => {
  const quiz: Quiz = {
    id: 'quiz-1',
    title: 'Mechanik',
    subject: 'Physik',
    gradeLevel: 'Klasse 9',
    difficulty: 'mittel',
    createdAt: new Date().toISOString(),
    source: 'offline',
    questions: [
      question({ id: 'a', points: 3, answer: 'Newton' }),
      question({ id: 'b', type: 'calculation', points: 2, answer: '10' }),
      question({ id: 'c', type: 'multiple-choice', points: 1, answer: 'A' }),
    ],
  };

  it('scores correct answers and records open questions', () => {
    const result = scoreAttempt(quiz, { a: 'Newton', b: '10', c: 'B' });
    expect(result.points).toBe(5);
    expect(result.maxPoints).toBe(6);
    expect(result.correctIds).toEqual(['a', 'b']);
    expect(result.wrongIds).toEqual(['c']);
  });

  it('treats missing answers as wrong without crashing', () => {
    const result = scoreAttempt(quiz, {});
    expect(result.points).toBe(0);
    expect(result.wrongIds).toHaveLength(3);
  });
});
