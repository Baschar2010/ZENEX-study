import { beforeEach, describe, expect, it } from 'vitest';
import {
  closeDb,
  dbBulkPut,
  dbByIndex,
  dbClear,
  dbCount,
  dbDelete,
  dbGet,
  dbGetAll,
  dbPut,
} from './db';
import type { Card } from './types';

interface Entry {
  id: string;
  value: string;
}

describe('IndexedDB layer', () => {
  beforeEach(async () => {
    await dbClear('kv');
    await dbClear('cards');
  });

  it('stores, reads and deletes records', async () => {
    await dbPut<Entry>('kv', { id: 'one', value: 'eins' });
    expect(await dbGet<Entry>('kv', 'one')).toEqual({ id: 'one', value: 'eins' });

    await dbPut<Entry>('kv', { id: 'one', value: 'geändert' });
    expect((await dbGet<Entry>('kv', 'one'))?.value).toBe('geändert');

    await dbDelete('kv', 'one');
    expect(await dbGet<Entry>('kv', 'one')).toBeUndefined();
  });

  it('bulk writes and counts records', async () => {
    await dbBulkPut<Entry>('kv', [
      { id: 'a', value: 'A' },
      { id: 'b', value: 'B' },
      { id: 'c', value: 'C' },
    ]);
    expect(await dbCount('kv')).toBe(3);
    const all = await dbGetAll<Entry>('kv');
    expect(all).toHaveLength(3);
    expect(all.map((entry) => entry.id).sort()).toEqual(['a', 'b', 'c']);
  });

  it('queries records through an index', async () => {
    const base: Omit<Card, 'id' | 'deckId'> = {
      front: 'Frage',
      back: 'Antwort',
      ease: 2.5,
      interval: 1,
      due: new Date().toISOString(),
      reviews: 0,
      lapses: 0,
      createdAt: new Date().toISOString(),
    };
    await dbPut<Card>('cards', { ...base, id: 'c1', deckId: 'deck-a' });
    await dbPut<Card>('cards', { ...base, id: 'c2', deckId: 'deck-b' });
    await dbPut<Card>('cards', { ...base, id: 'c3', deckId: 'deck-a' });
    const deckA = await dbByIndex<Card>('cards', 'deckId', 'deck-a');
    expect(deckA.map((card) => card.id).sort()).toEqual(['c1', 'c3']);
  });

  it('clears one store without touching another', async () => {
    await dbPut<Entry>('kv', { id: 'keep', value: 'ja' });
    const base: Omit<Card, 'id' | 'deckId'> = {
      front: 'F',
      back: 'A',
      ease: 2.5,
      interval: 1,
      due: new Date().toISOString(),
      reviews: 0,
      lapses: 0,
      createdAt: new Date().toISOString(),
    };
    await dbPut<Card>('cards', { ...base, id: 'c1', deckId: 'deck-a' });
    await dbClear('cards');
    expect(await dbCount('cards')).toBe(0);
    expect(await dbGet<Entry>('kv', 'keep')).toBeDefined();
  });

  it('can close and reopen the database', async () => {
    await dbPut<Entry>('kv', { id: 'persist', value: 'bleibt' });
    await closeDb();
    expect((await dbGet<Entry>('kv', 'persist'))?.value).toBe('bleibt');
  });
});
