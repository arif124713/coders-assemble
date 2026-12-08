import { describe, expect, it } from 'vitest';
import { rankBetter, rankFor, rankScore } from '@/systems/ranking';

describe('ranking (deterministic)', () => {
  it('awards S for a fast, clean, complete run', () => {
    const stats = { timeMs: 60000, deaths: 0, keysCollected: 3, keysRequired: 3, patchesRepaired: 1, secrets: 1 };
    expect(rankScore(stats)).toBe(98);
    expect(rankFor(stats)).toBe('S');
  });

  it('penalizes deaths, time and missing keys monotonically', () => {
    const base = { timeMs: 60000, deaths: 0, keysCollected: 3, keysRequired: 3 };
    const withDeaths = rankScore({ ...base, deaths: 3 });
    const slow = rankScore({ ...base, timeMs: 60000 + 300000 });
    const missing = rankScore({ ...base, keysCollected: 1 });
    expect(withDeaths).toBeLessThan(rankScore(base));
    expect(slow).toBeLessThan(rankScore(base));
    expect(missing).toBeLessThan(rankScore(base));
  });

  it('falls to C for a rough run and clamps at 0', () => {
    const stats = { timeMs: 1800000, deaths: 20, keysCollected: 0, keysRequired: 3 };
    expect(rankScore(stats)).toBe(0);
    expect(rankFor(stats)).toBe('C');
  });

  it('rankBetter keeps the stronger rank', () => {
    expect(rankBetter('B', 'A')).toBe('A');
    expect(rankBetter(undefined, 'C')).toBe('C');
    expect(rankBetter('S', undefined)).toBe('S');
    expect(rankBetter(undefined, undefined)).toBeUndefined();
  });
});
