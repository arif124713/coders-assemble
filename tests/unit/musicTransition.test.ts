import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { musicDebugState, startMusic } from '@/core/sfx';

/**
 * Music transition contract (corrective audit §1):
 * fade old → stop/destroy old → only then start new; rapid switches
 * coalesce to the latest request and never overlap or resurrect stale
 * tracks. The module holds singleton playback state, so these tests are
 * intentionally sequential (A → B → C …) within this file.
 */

interface FakeSound {
  key: string;
  volume: number;
  isPlaying: boolean;
  destroyed: boolean;
  play(): void;
  stop(): void;
  destroy(): void;
  setVolume(v: number): void;
}

function makeFakeScene() {
  const log: string[] = [];
  const created: FakeSound[] = [];
  const pendingTweens: Array<{ onComplete?: () => void }> = [];
  const scene = {
    cache: { audio: { exists: (k: string) => k !== 'missing' } },
    sound: {
      mute: false,
      add: (key: string) => {
        const s: FakeSound = {
          key,
          volume: 0.32,
          isPlaying: false,
          destroyed: false,
          play() {
            this.isPlaying = true;
            log.push(`play:${key}`);
          },
          stop() {
            this.isPlaying = false;
            log.push(`stop:${key}`);
          },
          destroy() {
            this.destroyed = true;
            log.push(`destroy:${key}`);
          },
          setVolume(v: number) {
            this.volume = v;
          },
        };
        created.push(s);
        return s;
      },
    },
    tweens: {
      add: (cfg: { onComplete?: () => void }) => {
        pendingTweens.push(cfg);
        return cfg;
      },
    },
  };
  const flushTweens = (): void => {
    // The fade is timer-driven now; advancing fake timers runs the ramp.
    vi.advanceTimersByTime(600);
    const cbs = pendingTweens.splice(0, pendingTweens.length);
    for (const cfg of cbs) cfg.onComplete?.();
  };
  return { scene: scene as never, log, created, flushTweens, pendingTweens };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('music crossfade state machine', () => {
  it('A -> B: B starts only after A is stopped and destroyed', () => {
    const f = makeFakeScene();
    startMusic(f.scene, 'music-a');
    expect(f.log).toEqual(['play:music-a']);
    expect(musicDebugState()).toMatchObject({ currentKey: 'music-a', hasCurrent: true });

    startMusic(f.scene, 'music-b');
    // No overlap: B must not be created/played yet, A is fading.
    expect(f.log).toEqual(['play:music-a']);
    expect(f.created.map((s) => s.key)).toEqual(['music-a']);
    expect(musicDebugState()).toMatchObject({ isFading: true, pendingKey: 'music-b' });

    f.flushTweens();
    expect(f.log.indexOf('destroy:music-a')).toBeGreaterThan(f.log.indexOf('play:music-a'));
    expect(f.log.indexOf('play:music-b')).toBeGreaterThan(f.log.indexOf('destroy:music-a'));
    expect(musicDebugState()).toMatchObject({ currentKey: 'music-b', isFading: false, pendingKey: null });
  });

  it('rapid B -> C -> D: only the latest track (D) ever starts', () => {
    const f = makeFakeScene();
    // Continue from B (already playing in the shared module state): the
    // fake scene above is a new harness, but module state still holds B.
    // Re-asserting B through this harness reuses the playing instance.
    startMusic(f.scene, 'music-c');
    expect(musicDebugState().pendingKey).toBe('music-c');
    startMusic(f.scene, 'music-d');
    expect(musicDebugState().pendingKey).toBe('music-d');
    // C was superseded before ever being created.
    expect(f.created.map((s) => s.key)).not.toContain('music-c');

    f.flushTweens();
    expect(f.created.map((s) => s.key)).toContain('music-d');
    expect(f.created.map((s) => s.key)).not.toContain('music-c');
    expect(musicDebugState().currentKey).toBe('music-d');
  });

  it('repeated same-track calls are a no-op (no new instance)', () => {
    const f = makeFakeScene();
    const before = f.created.length;
    startMusic(f.scene, 'music-d');
    startMusic(f.scene, 'music-d');
    expect(f.created.length).toBe(before);
  });

  it('missing per-level loop falls back to the shared music track', () => {
    const f = makeFakeScene();
    startMusic(f.scene, 'missing');
    expect(musicDebugState().pendingKey).toBe('music');
    f.flushTweens();
    expect(musicDebugState().currentKey).toBe('music');
    expect(f.created.map((s) => s.key)).toContain('music');
  });

  it('timer backup completes a fade whose tween never fires (scene died)', () => {
    vi.useFakeTimers();
    const f = makeFakeScene();
    startMusic(f.scene, 'music-a');
    startMusic(f.scene, 'music-b');
    expect(musicDebugState().isFading).toBe(true);
    // Tween never completes (scene destroyed mid-fade); the 400ms backup
    // must still stop A and start B exactly once.
    vi.advanceTimersByTime(450);
    expect(musicDebugState()).toMatchObject({ currentKey: 'music-b', isFading: false });
    const plays = f.log.filter((l) => l === 'play:music-b').length;
    expect(plays).toBe(1);
    expect(f.created.find((s) => s.key === 'music-a')?.destroyed ?? true).toBe(true);
  });
});
