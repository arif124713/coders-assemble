import type Phaser from 'phaser';

/**
 * Guarded sound playback (Decodify: Coders Assemble).
 *
 * Every function is safe with missing audio files, no user gesture yet, or
 * a muted device — the game must boot and play silently if `public/audio/`
 * is deleted. Mute state persists in localStorage like tuning overrides.
 */

const MUTE_KEY = 'decodify.muted.v1';
const MOTION_KEY = 'decodify.reduced-motion.v1';
let muted: boolean | null = null;
let musicInstance: Phaser.Sound.BaseSound | null = null;
let musicKey: string | null = null;
/** Track currently fading out (never overlaps the incoming track). */
let fadingInstance: Phaser.Sound.BaseSound | null = null;
/** Latest requested track while a fade is in flight (latest wins). */
let pendingKey: string | null = null;
let pendingScene: Phaser.Scene | null = null;

function loadMuted(): boolean {
  if (muted !== null) return muted;
  try {
    muted = typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    muted = false;
  }
  return muted;
}

/** Apply the persisted mute choice (call once at boot). */
export function initMute(scene: Phaser.Scene): void {
  try {
    scene.sound.mute = loadMuted();
  } catch {
    // Sound context not ready yet — playSfx re-applies on every call.
  }
}

export function isMuted(): boolean {
  return loadMuted();
}

/** Reduced-motion setting (persisted; default off = full effects). */
export function reducedMotionEnabled(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(MOTION_KEY) === '1';
  } catch {
    return false;
  }
}

export function setReducedMotion(enabled: boolean): void {
  try {
    localStorage.setItem(MOTION_KEY, enabled ? '1' : '0');
  } catch {
    // Storage unavailable — setting simply does not persist.
  }
}

/** Toggle mute, persist, and return the new state. */
export function toggleMute(scene: Phaser.Scene): boolean {
  muted = !loadMuted();
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    scene.sound.mute = muted;
  } catch {
    // Private mode / no sound context — in-memory flag still applies.
  }
  return muted;
}

/** Play a one-shot SFX if the file was preloaded; never throws. */
export function playSfx(
  scene: Phaser.Scene,
  key: string,
  options: { volume?: number; rate?: number } = {},
): void {
  try {
    if (!scene.cache.audio.exists(key)) return;
    scene.sound.mute = loadMuted();
    scene.sound.play(key, { volume: options.volume ?? 0.6, rate: options.rate ?? 1 });
  } catch {
    // Audio is decoration only — never break gameplay for a sound.
  }
}

function startTrack(scene: Phaser.Scene, key: string): void {
  if (musicInstance) {
    if (musicKey === key && !musicInstance.isPlaying) musicInstance.play();
    return;
  }
  if (!scene.cache.audio.exists(key)) return;
  scene.sound.mute = loadMuted();
  musicInstance = scene.sound.add(key, { loop: true, volume: 0.32 });
  musicKey = key;
  musicInstance.play();
}

/** Stop/destroy the fading track, then start the latest pending track. */
function completeFade(): void {
  const old = fadingInstance;
  if (!old) return;
  fadingInstance = null;
  try { old.stop(); } catch { /* already gone */ }
  try { old.destroy(); } catch { /* already gone */ }
  const key = pendingKey;
  const scene = pendingScene;
  pendingKey = null;
  pendingScene = null;
  if (key && scene) startTrack(scene, key);
}

/**
 * Start (or switch) the looping music after a user gesture.
 *
 * A switch fades the old track to zero, stops/destroys it, and only then
 * starts the new track — tracks never overlap. Rapid switches coalesce:
 * while a fade is in flight only the latest request is kept, and stale
 * completions can never start a superseded track. A timer backup ensures
 * the transition completes even if the originating scene is destroyed
 * mid-fade (its tweens would otherwise never fire onComplete).
 */
export function startMusic(scene: Phaser.Scene, key = 'music'): void {
  try {
    // Missing per-level loop → fall back to the shared loop, then to silence.
    const wanted = scene.cache.audio.exists(key) ? key : 'music';
    if (!scene.cache.audio.exists(wanted)) return;

    if (musicInstance && musicKey === wanted) {
      if (!musicInstance.isPlaying) musicInstance.play();
      return;
    }
    if (!musicInstance && !fadingInstance) {
      startTrack(scene, wanted);
      return;
    }

    // Switch (or coalesce into the fade already running): latest wins.
    pendingKey = wanted;
    pendingScene = scene;
    if (!musicInstance) return; // fade in flight; its completion starts `wanted`

    const old = musicInstance;
    musicInstance = null;
    musicKey = null;
    fadingInstance = old;
    let done = false;
    const finish = (): void => {
      if (done) return;
      done = true;
      completeFade();
    };
    // Manual volume ramp (not a Tween): tweening a Phaser sound's
    // `volume` property throws once the instance is destroyed (`gain`
    // becomes null). Guarded setVolume steps cannot outlive the instance.
    let startVol = 0.32;
    const oldSound = old as unknown as { volume?: number; setVolume?: (v: number) => void };
    try {
      if (typeof oldSound.volume === 'number') startVol = oldSound.volume;
    } catch {
      // Keep the default starting volume.
    }
    let step = 0;
    const steps = 8;
    const timer = setInterval(() => {
      step += 1;
      try {
        oldSound.setVolume?.(Math.max(0, startVol * (1 - step / steps)));
      } catch {
        clearInterval(timer);
        finish();
        return;
      }
      if (step >= steps) {
        clearInterval(timer);
        finish();
      }
    }, 40);
    // Backup completion if anything above dies with the scene.
    setTimeout(finish, 500);
  } catch {
    // Silent game is always acceptable.
  }
}

/** Adjust playback rate of the current loop (boss intensity). Guarded. */
export function setMusicRate(rate: number): void {
  try {
    const inst = musicInstance as unknown as { setRate?: (r: number) => void } | null;
    inst?.setRate?.(rate);
  } catch {
    // Rate is decoration only.
  }
}

/** Observable music state (used by tests/diagnostics; read-only). */
export function musicDebugState(): {
  currentKey: string | null;
  hasCurrent: boolean;
  isFading: boolean;
  pendingKey: string | null;
} {
  return {
    currentKey: musicKey,
    hasCurrent: musicInstance !== null,
    isFading: fadingInstance !== null,
    pendingKey,
  };
}

const AMBIENT_KEY = 'decodify.ambientTweens';

/** Register a looping decorative tween so Reduced Motion can calm it. */
export function trackAmbientTween(
  scene: Phaser.Scene,
  tween: Phaser.Tweens.Tween,
): Phaser.Tweens.Tween {
  try {
    let list = scene.registry.get(AMBIENT_KEY) as Phaser.Tweens.Tween[] | undefined;
    if (!Array.isArray(list)) {
      list = [];
      scene.registry.set(AMBIENT_KEY, list);
    }
    list.push(tween);
  } catch {
    // Registry unavailable — tween simply is not tracked.
  }
  return tween;
}

/** Stop every tracked decorative tween (Reduced Motion turned on). */
export function calmAmbientTweens(scene: Phaser.Scene): void {
  try {
    const list = scene.registry.get(AMBIENT_KEY) as Phaser.Tweens.Tween[] | undefined;
    if (!Array.isArray(list)) return;
    for (const tween of list) {
      try { tween.stop(); } catch { /* already gone */ }
    }
  } catch {
    // Nothing to calm.
  }
}
