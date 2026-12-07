import { describe, expect, it } from 'vitest';
import { dueCards, isDue, nextReviewLabel, retentionLabel, scheduleCard } from './srs';
import type { Card } from './types';

const now = new Date('2026-05-10T12:00:00.000Z');

function card(overrides: Partial<Card> = {}): Card {
  return {
    id: 'card-1',
    deckId: 'deck-1',
    front: 'Was ist 2 + 2?',
    back: '4',
    ease: 2.5,
    interval: 0,
    due: now.toISOString(),
    reviews: 0,
    lapses: 0,
    createdAt: now.toISOString(),
    ...overrides,
  };
}

describe('scheduleCard', () => {
  it('schedules a fresh good review for tomorrow', () => {
    const next = scheduleCard(card(), 'good', now);
    expect(next.interval).toBe(1);
    expect(next.reviews).toBe(1);
    expect(next.lapses).toBe(0);
    expect(next.due).toBe(new Date(now.getTime() + 86_400_000).toISOString());
  });

  it('schedules a fresh easy review after three days', () => {
    const next = scheduleCard(card(), 'easy', now);
    expect(next.interval).toBe(3);
  });

  it('repeats an "again" card in ten minutes and counts the lapse', () => {
    const next = scheduleCard(card({ interval: 6, reviews: 3 }), 'again', now);
    expect(next.interval).toBe(0);
    expect(next.lapses).toBe(1);
    expect(next.due).toBe(new Date(now.getTime() + 600_000).toISOString());
    expect(next.ease).toBeLessThan(2.5);
  });

  it('grows the interval for mature good reviews', () => {
    const mature = card({ interval: 10, reviews: 3, ease: 2.5 });
    const next = scheduleCard(mature, 'good', now);
    expect(next.interval).toBeGreaterThanOrEqual(24);
    expect(next.ease).toBeGreaterThanOrEqual(2.5);
  });

  it('keeps ease at or above 1.3', () => {
    let current = card({ ease: 1.3, reviews: 3, interval: 5 });
    for (let index = 0; index < 5; index += 1) current = scheduleCard(current, 'again', now);
    expect(current.ease).toBeGreaterThanOrEqual(1.3);
  });
});

describe('due helpers', () => {
  it('sorts due cards oldest first and ignores future cards', () => {
    const cards = [
      card({ id: 'future', due: new Date(now.getTime() + 86_400_000).toISOString() }),
      card({ id: 'newer', due: new Date(now.getTime() - 3_600_000).toISOString() }),
      card({ id: 'older', due: new Date(now.getTime() - 7_200_000).toISOString() }),
    ];
    expect(dueCards(cards, now).map((item) => item.id)).toEqual(['older', 'newer']);
    expect(isDue(cards[0], now)).toBe(false);
    expect(isDue(cards[2], now)).toBe(true);
  });

  it('labels retention and next review in German', () => {
    expect(retentionLabel(card())).toBe('Neu');
    expect(retentionLabel(card({ reviews: 2, interval: 2 }))).toBe('Übend');
    expect(retentionLabel(card({ reviews: 2, interval: 8 }))).toBe('Sicher');
    expect(retentionLabel(card({ reviews: 2, interval: 30 }))).toBe('Gefestigt');
    expect(nextReviewLabel(card({ due: new Date(Date.now() - 1000).toISOString() }))).toBe('Jetzt fällig');
    expect(nextReviewLabel(card({ due: new Date(Date.now() + 86_400_000).toISOString() }))).toBe('Morgen');
  });
});
