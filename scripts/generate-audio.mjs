/**
 * Generates the game's tiny synthesized SFX/music WAVs (no external assets,
 * no licensing concerns). Run: `node scripts/generate-audio.mjs`
 * Outputs mono 16-bit 22050 Hz WAVs into public/audio/. The game must stay
 * playable if these files are deleted (playback is guarded in src/core/sfx.ts).
 * For richer produced audio, see docs/asset-prompts/ASSET_PROMPTS.md (S1–M1).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'audio');
const SR = 22050;

function frac(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function encodeWav(samples) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  return buf;
}

/** Render segments: [{dur, f0, f1, vol, type}] with exponential-ish decay. */
function render(segments, { noise = 0 } = {}) {
  const total = segments.reduce((a, s) => a + s.dur, 0);
  const out = new Array(Math.floor(total * SR)).fill(0);
  let start = 0;
  for (const seg of segments) {
    const len = Math.floor(seg.dur * SR);
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      const f = seg.f0 + (seg.f1 - seg.f0) * (i / len);
      phase += (2 * Math.PI * f) / SR;
      let s = Math.sin(phase);
      if (seg.type === 'bright') s += 0.4 * Math.sin(phase * 2) + 0.15 * Math.sin(phase * 3);
      const env = Math.exp(-3.2 * (t / seg.dur)) * Math.min(1, t * 60 + 0.15);
      out[start + i] += (s / 1.4) * seg.vol * env;
      if (noise > 0) out[start + i] += (frac(i + start) - 0.5) * noise * env;
    }
    start += len;
  }
  let peak = 1e-6;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  return out.map((v) => (v / Math.max(peak, 0.9)) * 0.85);
}

const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

const files = {
  'jump.wav': render([{ dur: 0.18, f0: 300, f1: 720, vol: 0.5, type: 'bright' }]),
  'coin.wav': render([
    { dur: 0.07, f0: 990, f1: 990, vol: 0.45, type: 'bright' },
    { dur: 0.16, f0: 1320, f1: 1320, vol: 0.45, type: 'bright' },
  ]),
  'stomp.wav': render([{ dur: 0.16, f0: 190, f1: 55, vol: 0.7 }], { noise: 0.25 }),
  'spring.wav': render([{ dur: 0.26, f0: 180, f1: 950, vol: 0.5, type: 'bright' }]),
  'hurt.wav': render([{ dur: 0.22, f0: 240, f1: 90, vol: 0.55, type: 'bright' }]),
  'key.wav': render([
    { dur: 0.09, f0: midi(76), f1: midi(76), vol: 0.5, type: 'bright' },
    { dur: 0.09, f0: midi(81), f1: midi(81), vol: 0.5, type: 'bright' },
    { dur: 0.24, f0: midi(88), f1: midi(88), vol: 0.5, type: 'bright' },
  ]),
  'terminal.wav': render([
    { dur: 0.65, f0: 850, f1: 110, vol: 0.55 },
    { dur: 0.18, f0: 880, f1: 880, vol: 0.4, type: 'bright' },
  ]),
  'victory.wav': render([
    { dur: 0.12, f0: midi(72), f1: midi(72), vol: 0.45, type: 'bright' },
    { dur: 0.12, f0: midi(76), f1: midi(76), vol: 0.45, type: 'bright' },
    { dur: 0.12, f0: midi(79), f1: midi(79), vol: 0.45, type: 'bright' },
    { dur: 0.34, f0: midi(84), f1: midi(84), vol: 0.5, type: 'bright' },
  ]),
  // Cinematic-upgrade one-shots (original synth, guarded playback).
  'neural.wav': render([
    { dur: 0.07, f0: 880, f1: 880, vol: 0.4, type: 'bright' },
    { dur: 0.12, f0: 1320, f1: 1320, vol: 0.4, type: 'bright' },
  ]),
  'patch.wav': render([
    { dur: 0.14, f0: 220, f1: 440, vol: 0.5, type: 'bright' },
    { dur: 0.14, f0: 440, f1: 880, vol: 0.5, type: 'bright' },
    { dur: 0.22, f0: 880, f1: 1320, vol: 0.45, type: 'bright' },
  ], { noise: 0.06 }),
  'villain.wav': render([
    { dur: 0.45, f0: midi(36), f1: midi(36), vol: 0.65 },
    { dur: 0.45, f0: midi(37), f1: midi(35), vol: 0.6 },
  ]),
};

// 8-second seamless minor-key loop: bass pulse + slow arpeggio, 16 steps.
const musicSteps = [];
const roots = [45, 41, 48, 43]; // A2 F2 C3 G2 (midi)
const arp = [0, 3, 7, 12, 7, 3];
for (let bar = 0; bar < 4; bar++) {
  for (let s = 0; s < 4; s++) {
    const stepIdx = bar * 4 + s;
    const root = roots[bar];
    musicSteps.push({ dur: 0.48, f0: midi(root), f1: midi(root), vol: 0.34, type: 'bright' });
    musicSteps.push({ dur: 0.015, f0: midi(root + arp[(stepIdx + bar) % arp.length]), f1: midi(root + arp[(stepIdx + bar) % arp.length]), vol: 0.0 });
  }
}
const musicRaw = render(musicSteps.slice(0, 32));
// Pad/trim to exactly 8 seconds for a clean loop boundary.
const target = SR * 8;
while (musicRaw.length < target) musicRaw.push(0);
const music = musicRaw.slice(0, target).map((v) => v * 0.55);
files['music.wav'] = music;

// Distinct seamless 8s loops per campaign level (fallback-safe: the game
// only plays these when the files exist). Alternating bass/arp steps.
function makeLoop(roots, arpNotes, stepDur = 0.25, vol = 0.5) {
  const segs = [];
  for (let bar = 0; bar < 4; bar++) {
    for (let s = 0; s < 4; s++) {
      const root = roots[bar];
      segs.push({ dur: stepDur, f0: midi(root), f1: midi(root), vol: vol * 0.7, type: 'bright' });
      segs.push({
        dur: stepDur,
        f0: midi(root + arpNotes[(s + bar) % arpNotes.length]),
        f1: midi(root + arpNotes[(s + bar) % arpNotes.length]),
        vol: vol * 0.45,
        type: 'bright',
      });
    }
  }
  const raw = render(segs);
  while (raw.length < target) raw.push(0);
  return raw.slice(0, target).map((v) => v * 0.55);
}
// Level 1: brighter A-minor climb. Level 2: lower, darker D-minor descent.
files['music-n1.wav'] = makeLoop([45, 41, 48, 43], [12, 15, 19, 24, 19, 15]);
files['music-n2.wav'] = makeLoop([38, 36, 41, 34], [12, 14, 19, 12, 17, 14]);

mkdirSync(OUT, { recursive: true });
for (const [name, samples] of Object.entries(files)) {
  writeFileSync(join(OUT, name), encodeWav(samples));
  console.log(name, `${samples.length} samples`);
}
console.log('done ->', OUT);
