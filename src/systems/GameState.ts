import { bus } from '@/core/EventBus';
import type { ObjectiveKeyId } from '@/types';

/**
 * Run state that must survive a scene restart: lives, coins, score.
 *
 * Kept as a module singleton on purpose — restarting the GameScene (death,
 * retry) should not wipe the run.
 */
class GameState {
  lives = 3;
  /** Coins collected across the whole run (shown in the HUD). */
  coins = 0;
  score = 0;
  /** Coins collected in the current level (saved as the level best). */
  levelCoins = 0;
  /** Score earned in the current level only (saved as the level best). */
  levelScore = 0;
  /** Mandatory objective keys collected in the current level attempt. */
  keys: ObjectiveKeyId[] = [];
  currentLevelId = '';

  // Level-entry snapshot so death / R-restart rolls the economy back instead
  // of letting the same coins be farmed repeatedly (audit P0-04).
  private entryCoins = 0;
  private entryScore = 0;
  private restorePending = false;

  startRun(levelId: string): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.restorePending = false;
    this.startLevel(levelId);
  }

  /** Mark the next startLevel() as a restart rollback (death / R / pause-restart). */
  prepareRestart(): void {
    this.restorePending = true;
  }

  /** Entering a new level keeps lives/score, resets per-level counters. */
  startLevel(levelId: string): void {
    if (this.restorePending) {
      this.coins = this.entryCoins;
      this.score = this.entryScore;
      this.restorePending = false;
    }
    this.currentLevelId = levelId;
    this.levelCoins = 0;
    this.levelScore = 0;
    this.keys = [];
    this.entryCoins = this.coins;
    this.entryScore = this.score;
  }

  /** Collect a mandatory security key. Returns false if already collected. */
  collectKey(keyId: ObjectiveKeyId): boolean {
    if (this.keys.includes(keyId)) return false;
    this.keys.push(keyId);
    bus.emit('objective:key-collected', { keyId, keys: [...this.keys] });
    return true;
  }

  addCoin(): void {
    this.coins += 1;
    this.levelCoins += 1;
    this.addScore(10);
    bus.emit('coins:changed', { coins: this.coins });
  }

  addScore(points: number): void {
    this.score += points;
    this.levelScore += points;
    bus.emit('score:changed', { score: this.score });
  }

  /** Returns true when the player still has lives left. */
  loseLife(): boolean {
    this.lives = Math.max(0, this.lives - 1);
    bus.emit('lives:changed', { lives: this.lives });
    return this.lives > 0;
  }

  reset(): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.levelScore = 0;
    this.keys = [];
    this.entryCoins = 0;
    this.entryScore = 0;
    this.restorePending = false;
    this.currentLevelId = '';
  }
}

export const gameState = new GameState();
