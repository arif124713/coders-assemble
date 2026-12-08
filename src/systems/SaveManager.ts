import { SAVE_KEY } from '@/config/game';
import { isRank, rankBetter, type Rank } from '@/systems/ranking';

/** Minimal storage interface so the save system is testable in Node. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface BestEntry {
  coins: number;
  score: number;
  /** Fastest completion time (Debug Protocol stats; absent in old saves). */
  timeMs?: number;
  /** Best rank achieved (absent in old saves). */
  rank?: Rank;
}

export interface SaveData {
  version: 1;
  /** Level ids the player may enter. */
  unlocked: string[];
  /** Personal bests per level id. */
  best: Record<string, BestEntry>;
}

const DEFAULT_UNLOCKED = ['nexus-01'];

function defaultSave(): SaveData {
  return { version: 1, unlocked: [...DEFAULT_UNLOCKED], best: {} };
}

function detectStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined') return null;
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

/**
 * Progress persistence. Deliberately boring: one JSON blob, one version field.
 *
 * If you add fields later, bump `version` and extend `migrate()` so old saves
 * keep working instead of silently resetting a participant's progress.
 */
export class SaveManager {
  private data: SaveData;

  constructor(private storage: StorageLike | null = detectStorage()) {
    this.data = this.load();
  }

  private load(): SaveData {
    if (!this.storage) return defaultSave();
    try {
      const raw = this.storage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      return this.migrate(JSON.parse(raw) as Partial<SaveData>);
    } catch {
      return defaultSave();
    }
  }

  private migrate(raw: Partial<SaveData>): SaveData {
    if (raw.version !== 1) return defaultSave();
    const best: Record<string, BestEntry> = {};
    if (raw.best && typeof raw.best === 'object') {
      for (const [levelId, entry] of Object.entries(raw.best)) {
        if (!entry || typeof entry !== 'object') continue;
        const e = entry as Partial<BestEntry>;
        const clean: BestEntry = {
          coins: Number.isFinite(e.coins) ? Math.max(0, Math.floor(e.coins as number)) : 0,
          score: Number.isFinite(e.score) ? Math.max(0, Math.floor(e.score as number)) : 0,
        };
        if (typeof e.timeMs === 'number' && Number.isFinite(e.timeMs) && e.timeMs > 0) {
          clean.timeMs = Math.floor(e.timeMs);
        }
        if (isRank(e.rank)) clean.rank = e.rank;
        best[levelId] = clean;
      }
    }
    return {
      version: 1,
      unlocked:
        Array.isArray(raw.unlocked) && raw.unlocked.length > 0
          ? [...new Set([...DEFAULT_UNLOCKED, ...raw.unlocked])]
          : [...DEFAULT_UNLOCKED],
      best,
    };
  }

  private persist(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Private mode / quota — progress simply will not persist.
    }
  }

  get snapshot(): SaveData {
    return {
      version: this.data.version,
      unlocked: [...this.data.unlocked],
      best: { ...this.data.best },
    };
  }

  isUnlocked(levelId: string): boolean {
    return this.data.unlocked.includes(levelId);
  }

  unlock(levelId: string): void {
    if (this.isUnlocked(levelId)) return;
    this.data.unlocked.push(levelId);
    this.persist();
  }

  /** Unlock every provided level id (used by the Level Select judge shortcut). */
  unlockAll(levelIds: string[]): void {
    let changed = false;
    for (const id of levelIds) {
      if (!this.isUnlocked(id)) {
        this.data.unlocked.push(id);
        changed = true;
      }
    }
    if (changed) this.persist();
  }

  bestFor(levelId: string): BestEntry | undefined {
    return this.data.best[levelId];
  }

  recordBest(levelId: string, entry: BestEntry): void {
    const previous = this.data.best[levelId];
    const merged: BestEntry = {
      coins: Math.max(previous?.coins ?? 0, entry.coins),
      score: Math.max(previous?.score ?? 0, entry.score),
    };
    if (entry.timeMs !== undefined || previous?.timeMs !== undefined) {
      merged.timeMs =
        entry.timeMs !== undefined && previous?.timeMs !== undefined
          ? Math.min(entry.timeMs, previous.timeMs)
          : (entry.timeMs ?? previous?.timeMs);
    }
    const rank = rankBetter(previous?.rank, entry.rank);
    if (rank) merged.rank = rank;
    this.data.best[levelId] = merged;
    this.persist();
  }

  reset(): void {
    this.data = defaultSave();
    this.persist();
  }
}

export const save = new SaveManager();
