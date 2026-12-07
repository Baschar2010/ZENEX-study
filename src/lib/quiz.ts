import type { Quiz, QuizQuestion } from './types';
import { normalizeText } from './utils';

export interface AnswerEvaluation {
  correct: boolean;
  /** 0..1 – short answers can be partially correct. */
  ratio: number;
  expected: string;
}

/** Extract every numeric value, including fractions and percentages, from a text. */
function numericValues(raw: string): number[] {
  const values: number[] = [];
  const text = raw.replace(/\s+/g, ' ');
  const fraction = /(-?\d+(?:[.,]\d+)?)\s*\/\s*(-?\d+(?:[.,]\d+)?)/g;
  let match: RegExpExecArray | null;
  while ((match = fraction.exec(text))) {
    const denominator = Number(match[2].replace(',', '.'));
    if (denominator !== 0) values.push(Number(match[1].replace(',', '.')) / denominator);
  }
  const rest = text.replace(fraction, ' ');
  const percent = /(-?\d+(?:[.,]\d+)?)\s*%/g;
  while ((match = percent.exec(rest))) values.push(Number(match[1].replace(',', '.')) / 100);
  const restWithoutPercent = rest.replace(percent, ' ');
  const plain = /-?\d+(?:[.,]\d+)?/g;
  while ((match = plain.exec(restWithoutPercent))) values.push(Number(match[0].replace(',', '.')));
  return values;
}

function numericMatch(expected: string, response: string): boolean {
  const expectedValues = numericValues(expected);
  const responseValues = numericValues(response);
  if (!expectedValues.length || !responseValues.length) return false;
  return expectedValues.some((a) =>
    responseValues.some((b) => Math.abs(a - b) <= Math.max(0.005, Math.abs(a) * 0.01)),
  );
}

function textMatch(expected: string, response: string): boolean {
  const a = normalizeText(expected);
  const b = normalizeText(response);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.replace(/\s+/g, '') === b.replace(/\s+/g, '')) return true;
  if (numericMatch(expected, response)) return true;
  // Accept a compact answer when it contains the essential expected phrase.
  if (a.length >= 3 && b.includes(a)) return true;
  const expectedTokens = a.split(' ').filter((token) => token.length > 2);
  if (!expectedTokens.length) return false;
  const responseTokens = new Set(b.split(' '));
  const hits = expectedTokens.filter((token) => responseTokens.has(token)).length;
  return hits / expectedTokens.length >= 0.8;
}

export function evaluateAnswer(question: QuizQuestion, response: string): AnswerEvaluation {
  const raw = response.trim();
  const expected = question.answer.trim();
  if (!raw) return { correct: false, ratio: 0, expected };
  if (question.type === 'multiple-choice' || question.type === 'true-false') {
    const correct = normalizeText(raw) === normalizeText(expected);
    return { correct, ratio: correct ? 1 : 0, expected };
  }
  if (question.type === 'calculation') {
    const correct = numericMatch(expected, raw) || textMatch(expected, raw);
    return { correct, ratio: correct ? 1 : 0, expected };
  }
  const correct = textMatch(expected, raw);
  return { correct, ratio: correct ? 1 : 0, expected };
}

export function scoreAttempt(quiz: Quiz, answers: Record<string, string>): {
  points: number;
  maxPoints: number;
  correctIds: string[];
  wrongIds: string[];
} {
  let points = 0;
  let maxPoints = 0;
  const correctIds: string[] = [];
  const wrongIds: string[] = [];
  for (const question of quiz.questions) {
    maxPoints += question.points;
    const evaluation = evaluateAnswer(question, answers[question.id] ?? '');
    if (evaluation.correct) {
      points += question.points;
      correctIds.push(question.id);
    } else {
      wrongIds.push(question.id);
    }
  }
  return { points: Math.round(points * 100) / 100, maxPoints, correctIds, wrongIds };
}
