import { describe, expect, it } from 'vitest';
import { SaveManager, type StorageLike } from '@/systems/SaveManager';

function memoryStorage(): StorageLike & { dump: () => Map<string, string> } {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
    dump: () => data,
  };
}

describe('SaveManager', () => {
  it('starts with only the first level unlocked', () => {
    const save = new SaveManager(memoryStorage());
    // Coders Assemble slice (nexus-01) is the entry level now.
    expect(save.isUnlocked('nexus-01')).toBe(true);
    expect(save.isUnlocked('1-1')).toBe(false);
    expect(save.isUnlocked('1-2')).toBe(false);
  });

  it('persists unlocks across instances', () => {
    const storage = memoryStorage();
    const first = new SaveManager(storage);
    first.unlock('1-2');

    const second = new SaveManager(storage);
    expect(second.isUnlocked('1-2')).toBe(true);
  });

  it('keeps the best values, never the worst', () => {
    const save = new SaveManager(memoryStorage());
    save.recordBest('1-1', { coins: 10, score: 500 });
    save.recordBest('1-1', { coins: 4, score: 900 });

    expect(save.bestFor('1-1')).toEqual({ coins: 10, score: 900 });
  });

  it('resets to defaults', () => {
    const save = new SaveManager(memoryStorage());
    save.unlock('1-2');
    save.recordBest('1-1', { coins: 5, score: 50 });
    save.reset();

    expect(save.isUnlocked('1-2')).toBe(false);
    expect(save.bestFor('1-1')).toBeUndefined();
  });

  it('survives corrupt JSON', () => {
    const storage = memoryStorage();
    storage.setItem('decodify.save.v1', '{not json');
    const save = new SaveManager(storage);
    expect(save.isUnlocked('nexus-01')).toBe(true);
  });

  it('discards saves from an unknown version', () => {
    const storage = memoryStorage();
    storage.setItem('decodify.save.v1', JSON.stringify({ version: 99, unlocked: ['1-9'] }));
    const save = new SaveManager(storage);
    expect(save.isUnlocked('1-9')).toBe(false);
  });

  it('works with no storage at all (SSR / tests)', () => {
    const save = new SaveManager(null);
    expect(save.isUnlocked('nexus-01')).toBe(true);
    save.unlock('1-2');
    expect(save.isUnlocked('1-2')).toBe(true);
  });

  it('unlockAll unlocks every provided level id and persists', () => {
    const storage = memoryStorage();
    const first = new SaveManager(storage);
    first.unlockAll(['1-1', '1-2', '1-3']);

    const second = new SaveManager(storage);
    expect(second.isUnlocked('1-1')).toBe(true);
    expect(second.isUnlocked('1-2')).toBe(true);
    expect(second.isUnlocked('1-3')).toBe(true);
  });

  it('migrates old saves without time/rank and merges new stats', () => {
    const storage = memoryStorage();
    storage.setItem(
      'decodify.save.v1',
      JSON.stringify({ version: 1, unlocked: ['nexus-01', 'nexus-02'], best: { 'nexus-01': { coins: 7, score: 300 } } }),
    );
    const save = new SaveManager(storage);
    expect(save.bestFor('nexus-01')).toEqual({ coins: 7, score: 300 });

    save.recordBest('nexus-01', { coins: 5, score: 250, timeMs: 90000, rank: 'A' });
    expect(save.bestFor('nexus-01')).toEqual({ coins: 7, score: 300, timeMs: 90000, rank: 'A' });

    save.recordBest('nexus-01', { coins: 9, score: 100, timeMs: 120000, rank: 'C' });
    // Coins/score keep maxima, time keeps the minimum, rank keeps the best.
    expect(save.bestFor('nexus-01')).toEqual({ coins: 9, score: 300, timeMs: 90000, rank: 'A' });
  });

  it('sanitizes corrupt best entries instead of trusting them', () => {
    const storage = memoryStorage();
    storage.setItem(
      'decodify.save.v1',
      JSON.stringify({
        version: 1,
        unlocked: ['nexus-01'],
        best: { 'nexus-01': { coins: 'lots', score: -5, timeMs: -1, rank: 'Z' }, 'nexus-02': 'junk' },
      }),
    );
    const save = new SaveManager(storage);
    expect(save.bestFor('nexus-01')).toEqual({ coins: 0, score: 0 });
    expect(save.bestFor('nexus-02')).toBeUndefined();
  });
});
