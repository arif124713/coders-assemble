import { beforeEach, describe, expect, it } from 'vitest';
import { gameState } from '@/systems/GameState';

describe('GameState objectives + restart economy', () => {
  beforeEach(() => {
    gameState.reset();
  });

  it('collects each security key once and tracks per-level score', () => {
    gameState.startRun('nexus-01');
    expect(gameState.collectKey('access')).toBe(true);
    expect(gameState.collectKey('access')).toBe(false);
    expect(gameState.collectKey('root')).toBe(true);
    expect(gameState.keys).toEqual(['access', 'root']);

    gameState.addCoin();
    gameState.addScore(50);
    expect(gameState.levelScore).toBe(60);
    expect(gameState.score).toBe(60);
  });

  it('rolls back coins/score/keys on a prepared restart (no farming)', () => {
    gameState.startRun('nexus-01');
    gameState.addCoin();
    gameState.addCoin();
    gameState.addScore(50);
    gameState.collectKey('access');

    gameState.prepareRestart();
    gameState.startLevel('nexus-01');

    expect(gameState.coins).toBe(0);
    expect(gameState.score).toBe(0);
    expect(gameState.levelCoins).toBe(0);
    expect(gameState.levelScore).toBe(0);
    expect(gameState.keys).toEqual([]);
  });

  it('keeps run totals when advancing to the next level, snapshots there', () => {
    gameState.startRun('nexus-01');
    gameState.addScore(100);

    gameState.startLevel('1-1');
    expect(gameState.score).toBe(100);
    expect(gameState.levelScore).toBe(0);

    gameState.addScore(10);
    gameState.prepareRestart();
    gameState.startLevel('1-1');
    expect(gameState.score).toBe(100);
    expect(gameState.levelScore).toBe(0);
  });

  it('startRun clears keys and the pending restore flag', () => {
    gameState.startRun('nexus-01');
    gameState.collectKey('override');
    gameState.addScore(70);
    gameState.prepareRestart();

    gameState.startRun('nexus-01');
    expect(gameState.keys).toEqual([]);
    expect(gameState.score).toBe(0);
    expect(gameState.levelScore).toBe(0);
  });
});
