import type { AppStats, Card, CorrectionResult, QuizAttempt, StudyPlanItem, StudySession, SubjectStat } from './types';
import { percent } from './utils';

function dayKey(iso: string | Date): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export function computeStreak(events: string[], now = new Date()): number {
  const days = new Set(events.map((event) => dayKey(event)));
  let streak = 0;
  const cursor = new Date(now);
  if (!days.has(dayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(dayKey(cursor))) return 0;
  }
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function computeSubjectStats(attempts: QuizAttempt[], corrections: CorrectionResult[]): SubjectStat[] {
  const map = new Map<string, SubjectStat>();
  for (const attempt of attempts) {
    const entry = map.get(attempt.subject) ?? { subject: attempt.subject, attempts: 0, points: 0, maxPoints: 0 };
    entry.attempts += 1;
    entry.points += attempt.points;
    entry.maxPoints += attempt.maxPoints;
    map.set(attempt.subject, entry);
  }
  for (const correction of corrections) {
    const entry = map.get(correction.subject) ?? { subject: correction.subject, attempts: 0, points: 0, maxPoints: 0 };
    entry.attempts += 1;
    entry.points += correction.score;
    entry.maxPoints += correction.maxScore;
    map.set(correction.subject, entry);
  }
  return [...map.values()].sort((a, b) => b.attempts - a.attempts);
}

export function computeStats(input: {
  attempts: QuizAttempt[];
  sessions: StudySession[];
  cards: Card[];
  corrections: CorrectionResult[];
}): AppStats {
  const { attempts, sessions, cards, corrections } = input;
  const events = [
    ...sessions.map((session) => session.createdAt),
    ...attempts.map((attempt) => attempt.createdAt),
  ];
  return {
    totalMinutes: sessions.reduce((sum, session) => sum + session.minutes, 0),
    quizAttempts: attempts.length,
    cardsReviewed: cards.reduce((sum, card) => sum + card.reviews, 0),
    corrections: corrections.length,
    streak: computeStreak(events),
    subjectStats: computeSubjectStats(attempts, corrections),
  };
}

export function weeklyActivity(sessions: StudySession[], attempts: QuizAttempt[]): { label: string; minutes: number; date: string }[] {
  const result: { label: string; minutes: number; date: string }[] = [];
  const labels = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date();
    day.setDate(day.getDate() - offset);
    day.setHours(0, 0, 0, 0);
    const next = new Date(day);
    next.setDate(next.getDate() + 1);
    const minutes = sessions
      .filter((session) => {
        const time = new Date(session.createdAt).getTime();
        return time >= day.getTime() && time < next.getTime();
      })
      .reduce((sum, session) => sum + session.minutes, 0);
    const quizMinutes = attempts.filter((attempt) => {
      const time = new Date(attempt.createdAt).getTime();
      return time >= day.getTime() && time < next.getTime();
    }).length * 5;
    result.push({
      label: labels[day.getDay()],
      minutes: minutes + quizMinutes,
      date: day.toISOString(),
    });
  }
  return result;
}

export function weakestSubject(stats: SubjectStat[]): SubjectStat | null {
  const scored = stats.filter((stat) => stat.maxPoints > 0);
  if (!scored.length) return null;
  return [...scored].sort((a, b) => percent(a.points, a.maxPoints) - percent(b.points, b.maxPoints))[0];
}

export function strongestSubject(stats: SubjectStat[]): SubjectStat | null {
  const scored = stats.filter((stat) => stat.maxPoints > 0);
  if (!scored.length) return null;
  return [...scored].sort((a, b) => percent(b.points, b.maxPoints) - percent(a.points, a.maxPoints))[0];
}

export function buildRecommendations(input: {
  stats: AppStats;
  dueCards: number;
  plans: StudyPlanItem[];
  subjectStats: SubjectStat[];
}): { title: string; description: string; action: string; to: string; kind: 'review' | 'plan' | 'weak' | 'start' }[] {
  const recommendations: { title: string; description: string; action: string; to: string; kind: 'review' | 'plan' | 'weak' | 'start' }[] = [];
  if (input.dueCards > 0) {
    recommendations.push({
      title: `${input.dueCards} Lernkarten sind fällig`,
      description: 'Kurze Wiederholung jetzt festigt das Wissen langfristig.',
      action: 'Karten wiederholen',
      to: '/lernen/karten',
      kind: 'review',
    });
  }
  const openPlans = input.plans.filter((plan) => plan.status === 'open').sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  if (openPlans[0]) {
    recommendations.push({
      title: openPlans[0].title,
      description: `${openPlans[0].subject} · fällig am ${new Date(openPlans[0].dueDate).toLocaleDateString('de-DE')}`,
      action: 'Lernplan öffnen',
      to: '/fortschritt',
      kind: 'plan',
    });
  }
  const weak = weakestSubject(input.subjectStats);
  if (weak && percent(weak.points, weak.maxPoints) < 70) {
    recommendations.push({
      title: `Schwäche in ${weak.subject} erkannt`,
      description: `Nur ${percent(weak.points, weak.maxPoints)} % erreicht. Ein kurzes Quiz oder eine Erklärung hilft.`,
      action: 'Jetzt üben',
      to: '/lernen',
      kind: 'weak',
    });
  }
  if (weak && input.dueCards === 0 && recommendations.length < 3) {
    recommendations.push({
      title: `${weak.subject} gezielt wiederholen`,
      description: 'Erstelle Lernkarten zu deinem schwächsten Thema.',
      action: 'Lernkarten erstellen',
      to: '/erstellen?tab=karten',
      kind: 'review',
    });
  }
  if (!recommendations.length) {
    recommendations.push({
      title: 'Starte eine Lernsession',
      description: 'Der KI-Lernlehrer erklärt dir ein Thema oder prüft deine Lösung.',
      action: 'Lernen starten',
      to: '/lernen',
      kind: 'start',
    });
  }
  return recommendations.slice(0, 3);
}

export function last7DaysActivity(events: string[]): number {
  const cutoff = Date.now() - 7 * 86_400_000;
  return events.filter((event) => new Date(event).getTime() >= cutoff).length;
}
