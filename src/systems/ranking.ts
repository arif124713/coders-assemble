/**
 * Deterministic completion ranking (Debug Protocol).
 *
 * Pure function of the run stats — same inputs always give the same rank,
 * no randomness and no dependence on a perfect run:
 *   start 100
 *   − 8 per death
 *   − 3 per full 30 s of level time
 *   − 15 per missing mandatory key
 *   + 2 per repaired Patch Node, + 2 per secret (capped at 100)
 *   S ≥ 92 · A ≥ 78 · B ≥ 60 · C otherwise (clamped 0–100)
 */
export type Rank = 'S' | 'A' | 'B' | 'C';

export interface RankStats {
  timeMs: number;
  deaths: number;
  keysCollected: number;
  keysRequired: number;
  patchesRepaired?: number;
  secrets?: number;
}

export function rankScore(stats: RankStats): number {
  const missingKeys = Math.max(0, stats.keysRequired - stats.keysCollected);
  const raw =
    100 -
    Math.max(0, stats.deaths) * 8 -
    Math.floor(Math.max(0, stats.timeMs) / 30000) * 3 -
    missingKeys * 15 +
    Math.max(0, stats.patchesRepaired ?? 0) * 2 +
    Math.max(0, stats.secrets ?? 0) * 2;
  return Math.min(100, Math.max(0, raw));
}

export function rankFor(stats: RankStats): Rank {
  const score = rankScore(stats);
  if (score >= 92) return 'S';
  if (score >= 78) return 'A';
  if (score >= 60) return 'B';
  return 'C';
}

/** Ordering helper for best-rank merging (S best). */
export function rankBetter(a: Rank | undefined, b: Rank | undefined): Rank | undefined {
  if (!a) return b;
  if (!b) return a;
  const order: Record<Rank, number> = { S: 0, A: 1, B: 2, C: 3 };
  return order[a] <= order[b] ? a : b;
}

export function isRank(value: unknown): value is Rank {
  return value === 'S' || value === 'A' || value === 'B' || value === 'C';
}
