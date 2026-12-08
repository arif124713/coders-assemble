import type Phaser from 'phaser';

/**
 * Guarded sound playback (Decodify: Coders Assemble).
 *
 * Every function is safe with missing audio files, no user gesture yet, or
 * a muted device — the game must boot and play silently if `public/audio/`
 * is deleted. Mute state persists in localStorage like tuning overrides.
 */

const MUTE_KEY = 'decodify.muted.v1';
let muted: boolean | null = null;
let musicInstance: Phaser.Sound.BaseSound | null = null;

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

/** Start the looping music once (call after a user gesture). */
export function startMusic(scene: Phaser.Scene): void {
  try {
    if (musicInstance) {
      if (!musicInstance.isPlaying) musicInstance.play();
      return;
    }
    if (!scene.cache.audio.exists('music')) return;
    scene.sound.mute = loadMuted();
    musicInstance = scene.sound.add('music', { loop: true, volume: 0.32 });
    musicInstance.play();
  } catch {
    // Silent game is always acceptable.
  }
}
