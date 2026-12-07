import { describe, expect, it } from 'vitest';
import {
  buildRecommendations,
  computeStats,
  computeStreak,
  computeSubjectStats,
  strongestSubject,
  weakestSubject,
  weeklyActivity,
} from './stats';
import type { Card, CorrectionResult, QuizAttempt, StudyPlanItem, StudySession } from './types';

function at(year: number, month: number, day: number, hour = 12): Date {
  return new Date(year, month - 1, day, hour, 0, 0, 0);
}

function attempt(overrides: Partial<QuizAttempt> = {}): QuizAttempt {
  return {
    id: 'attempt-1',
    quizId: 'quiz-1',
    quizTitle: 'Bruchrechnung',
    subject: 'Mathematik',
    answers: {},
    points: 8,
    maxPoints: 10,
    correctIds: [],
    wrongIds: [],
    createdAt: at(2026, 5, 10).toISOString(),
    durationSec: 120,
    ...overrides,
  };
}

function session(overrides: Partial<StudySession> = {}): StudySession {
  return {
    id: 'session-1',
    minutes: 25,
    subject: 'Mathematik',
    kind: 'tutor',
    createdAt: at(2026, 5, 10).toISOString(),
    ...overrides,
  };
}

function card(overrides: Partial<Card> = {}): Card {
  return {
    id: 'card-1',
    deckId: 'deck-1',
    front: 'Frage',
    back: 'Antwort',
    ease: 2.5,
    interval: 1,
    due: at(2026, 5, 11).toISOString(),
    reviews: 3,
    lapses: 0,
    createdAt: at(2026, 5, 1).toISOString(),
    ...overrides,
  };
}

function correction(overrides: Partial<CorrectionResult> = {}): CorrectionResult {
  return {
    id: 'corr-1',
    title: 'Prüfung',
    subject: 'Deutsch',
    mode: 'text',
    inputText: 'Antwort',
    score: 7,
    maxScore: 10,
    verdict: 'teilweise',
    criteria: [],
    feedback: '',
    improvements: [],
    uncertain: false,
    source: 'heuristic',
    createdAt: at(2026, 5, 10).toISOString(),
    ...overrides,
  };
}

function plan(overrides: Partial<StudyPlanItem> = {}): StudyPlanItem {
  return {
    id: 'plan-1',
    title: 'Bruchrechnung wiederholen',
    subject: 'Mathematik',
    topic: 'Brüche',
    goal: 'Sicher rechnen',
    dueDate: at(2026, 5, 12).toISOString().slice(0, 10),
    repeat: 'none',
    status: 'open',
    priority: 'normal',
    minutes: 25,
    createdAt: at(2026, 5, 1).toISOString(),
    ...overrides,
  };
}

describe('computeStreak', () => {
  const now = at(2026, 5, 10);

  it('counts consecutive days including today', () => {
    const events = [at(2026, 5, 10), at(2026, 5, 9), at(2026, 5, 8)].map((date) => date.toISOString());
    expect(computeStreak(events, now)).toBe(3);
  });

  it('accepts a streak that ended yesterday', () => {
    const events = [at(2026, 5, 9), at(2026, 5, 8)].map((date) => date.toISOString());
    expect(computeStreak(events, now)).toBe(2);
  });

  it('returns zero after a gap of two days', () => {
    const events = [at(2026, 5, 7), at(2026, 5, 6)].map((date) => date.toISOString());
    expect(computeStreak(events, now)).toBe(0);
  });
});

describe('subject statistics', () => {
  it('combines quiz attempts and corrections per subject', () => {
    const stats = computeSubjectStats(
      [attempt(), attempt({ id: 'a2', points: 5, maxPoints: 10 })],
      [correction()],
    );
    const maths = stats.find((entry) => entry.subject === 'Mathematik');
    const german = stats.find((entry) => entry.subject === 'Deutsch');
    expect(maths).toMatchObject({ attempts: 2, points: 13, maxPoints: 20 });
    expect(german).toMatchObject({ attempts: 1, points: 7, maxPoints: 10 });
  });

  it('finds the strongest and weakest scored subject', () => {
    const stats = computeSubjectStats([attempt(), attempt({ id: 'a2', subject: 'Deutsch', points: 2, maxPoints: 10 })], []);
    expect(strongestSubject(stats)?.subject).toBe('Mathematik');
    expect(weakestSubject(stats)?.subject).toBe('Deutsch');
    expect(strongestSubject([])).toBeNull();
  });
});

describe('computeStats', () => {
  it('aggregates minutes, reviews and attempts', () => {
    const stats = computeStats({
      attempts: [attempt()],
      sessions: [session(), session({ id: 's2', minutes: 15 })],
      cards: [card(), card({ id: 'c2', reviews: 2 })],
      corrections: [correction()],
    });
    expect(stats.totalMinutes).toBe(40);
    expect(stats.quizAttempts).toBe(1);
    expect(stats.cardsReviewed).toBe(5);
    expect(stats.corrections).toBe(1);
    expect(stats.subjectStats).toHaveLength(2);
  });
});

describe('weeklyActivity', () => {
  it('returns seven days and counts quiz attempts as five minutes', () => {
    const today = new Date();
    const week = weeklyActivity(
      [session({ createdAt: today.toISOString(), minutes: 20 })],
      [attempt({ createdAt: today.toISOString() })],
    );
    expect(week).toHaveLength(7);
    expect(week[6].minutes).toBe(25);
    expect(week[6].date).toBeTruthy();
  });
});

describe('buildRecommendations', () => {
  const baseStats = {
    totalMinutes: 0,
    quizAttempts: 0,
    cardsReviewed: 0,
    corrections: 0,
    streak: 0,
    subjectStats: [],
  };

  it('prioritizes due cards, plans and weak subjects', () => {
    const recommendations = buildRecommendations({
      stats: baseStats,
      dueCards: 4,
      plans: [plan()],
      subjectStats: [{ subject: 'Mathematik', attempts: 2, points: 5, maxPoints: 10 }],
    });
    expect(recommendations.map((item) => item.kind)).toEqual(['review', 'plan', 'weak']);
    expect(recommendations[0].title).toContain('4 Lernkarten');
  });

  it('offers a start suggestion when there is nothing to do', () => {
    const recommendations = buildRecommendations({ stats: baseStats, dueCards: 0, plans: [], subjectStats: [] });
    expect(recommendations).toHaveLength(1);
    expect(recommendations[0].kind).toBe('start');
  });
});
