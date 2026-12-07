import type { Card } from './types';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

const DAY = 86_400_000;

export function dueCards(cards: Card[], now = new Date()): Card[] {
  return cards
    .filter((card) => new Date(card.due).getTime() <= now.getTime())
    .sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime());
}

export function isDue(card: Card, now = new Date()): boolean {
  return new Date(card.due).getTime() <= now.getTime();
}

export function scheduleCard(card: Card, rating: ReviewRating, now = new Date()): Card {
  const quality = rating === 'again' ? 2 : rating === 'hard' ? 3 : rating === 'good' ? 4 : 5;
  let ease = card.ease || 2.5;
  ease = Math.max(1.3, ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  let interval = card.interval;
  let lapses = card.lapses;

  if (rating === 'again') {
    interval = 0;
    lapses += 1;
  } else if (card.reviews === 0) {
    interval = rating === 'easy' ? 3 : 1;
  } else if (card.reviews === 1) {
    interval = rating === 'hard' ? 3 : rating === 'easy' ? 8 : 6;
  } else {
    const factor = rating === 'hard' ? Math.max(1.2, ease * 0.8) : rating === 'easy' ? ease * 1.25 : ease;
    interval = Math.max(1, Math.round(interval * factor));
  }

  const due = new Date(now.getTime() + (interval === 0 ? 10 * 60_000 : interval * DAY));
  return {
    ...card,
    ease: Math.round(ease * 100) / 100,
    interval,
    due: due.toISOString(),
    reviews: card.reviews + 1,
    lapses,
  };
}

export function retentionLabel(card: Card): string {
  if (card.reviews === 0) return 'Neu';
  if (card.interval >= 21) return 'Gefestigt';
  if (card.interval >= 7) return 'Sicher';
  if (card.interval >= 2) return 'Übend';
  return 'Frisch';
}

export function nextReviewLabel(card: Card): string {
  const diff = new Date(card.due).getTime() - Date.now();
  if (diff <= 0) return 'Jetzt fällig';
  const days = Math.ceil(diff / DAY);
  if (days === 1) return 'Morgen';
  return `in ${days} Tagen`;
}
