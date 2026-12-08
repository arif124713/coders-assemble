import Phaser from 'phaser';
import { seededRandom } from '@/utils/math';

/**
 * All art in the starter is **generated at runtime** with the canvas API.
 *
 * That is a deliberate choice:
 *  - no external asset downloads, no licensing questions
 *  - every pixel is replaceable — see docs/ASSETS.md
 *  - participants can read exactly how a sprite is made
 *
 * To use your own art, drop a PNG in `public/assets/` and either load it in
 * PreloadScene or replace a generator here.
 */

export const TEX = {
  hero: 'hero',
  walker: 'walker',
  npc: 'npc',
  coin: 'coin',
  key: 'key',
  goal: 'goal',
  spring: 'spring',
  spike: 'spike',
  platform: 'platform',
  particle: 'particle',
  tileGrass: 'tile-grass',
  tileDirt: 'tile-dirt',
  tileOneway: 'tile-oneway',
  tileNexusTop: 'tile-nexus-top',
  tileNexusDirt: 'tile-nexus-dirt',
  tileNexusOneway: 'tile-nexus-oneway',
  platformNexus: 'platform-nexus',
  terminalLocked: 'terminal-locked',
  terminalUnlocked: 'terminal-unlocked',
  patchNodeOff: 'patch-node-off',
  patchNodeOn: 'patch-node-on',
  patchBridge: 'patch-bridge',
  neuralAvatar: 'neural-avatar',
  antagonist: 'antagonist',
  debugPlatform: 'debug-platform',
  debugHazard: 'debug-hazard',
  root0: 'root0',
} as const;

/** Hero sheet: 12 frames of 32×32 (0 idle, 1–4 run, 5 jump, 6 fall, 7 hurt,
 * 8 land, 9 patch, 10 victory, 11 blink). Indices 0–7 match the starter. */
export const HERO_FRAME_SIZE = 32;
export const HERO_FRAME_COUNT = 12;

type Ctx = CanvasRenderingContext2D;

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
}

function rounded(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.closePath();
}

/* ------------------------------------------------------------------ tiles */

function drawDirt(ctx: Ctx): void {
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(0, 0, 32, 32);

  // subtle banding so large ground masses do not look flat
  ctx.fillStyle = 'rgba(0, 0, 0, 0.10)';
  ctx.fillRect(0, 22, 32, 10);

  const rand = seededRandom(7);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 10 + Math.floor(rand() * 20), 3, 2);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 4 + Math.floor(rand() * 16), 2, 2);
  }

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawGrassTop(ctx: Ctx): void {
  drawDirt(ctx);

  ctx.fillStyle = '#4fae56';
  ctx.fillRect(0, 0, 32, 9);
  ctx.fillStyle = '#6fd272';
  ctx.fillRect(0, 0, 32, 4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.fillRect(0, 9, 32, 2);

  // little blades poking down into the dirt
  ctx.fillStyle = '#4fae56';
  for (let i = 0; i < 4; i++) {
    const x = 3 + i * 8;
    ctx.fillRect(x, 9, 3, 3);
    ctx.fillRect(x + 1, 12, 1, 2);
  }
}

function drawOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#c98a4b';
  ctx.fillRect(0, 6, 32, 8);
  ctx.fillStyle = '#e8ab63';
  ctx.fillRect(0, 6, 32, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 12, 32, 2);
  // a hint of support so the platform reads as solid
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(6, 14, 3, 4);
  ctx.fillRect(23, 14, 3, 4);
}

/** Dark Nexus panel: reads as a corrupted server floor rather than dirt. */
function drawNexusDirt(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#0d1727';
  ctx.fillRect(0, 0, 32, 32);

  // Panel seams + subtle bevel.
  ctx.fillStyle = '#13233a';
  ctx.fillRect(0, 0, 32, 2);
  ctx.fillRect(0, 30, 32, 2);
  ctx.fillRect(0, 0, 2, 32);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(0, 28, 32, 4);

  // Circuit traces.
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(4, 10);
  ctx.lineTo(12, 10);
  ctx.lineTo(12, 18);
  ctx.lineTo(26, 18);
  ctx.moveTo(20, 8);
  ctx.lineTo(20, 14);
  ctx.stroke();
  ctx.fillStyle = 'rgba(34, 211, 238, 0.45)';
  ctx.fillRect(11, 9, 2, 2);
  ctx.fillRect(19, 7, 2, 2);
  ctx.fillRect(25, 17, 2, 2);

  // Sparse corruption pixels.
  const rand = seededRandom(19);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(232, 121, 249, 0.22)' : 'rgba(163, 230, 53, 0.13)';
    ctx.fillRect(3 + Math.floor(rand() * 26), 5 + Math.floor(rand() * 22), 2, 1);
  }

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawNexusTop(ctx: Ctx): void {
  drawNexusDirt(ctx);

  // Lit data edge along the walkable top.
  ctx.fillStyle = '#0e7490';
  ctx.fillRect(0, 0, 32, 5);
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(0, 0, 32, 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(2, 0, 28, 1);

  // Small connector notches.
  ctx.fillStyle = '#07111f';
  for (let i = 0; i < 4; i++) ctx.fillRect(5 + i * 8, 3, 3, 2);
}

function drawNexusOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // Floating data beam: only the top face is solid.
  ctx.fillStyle = 'rgba(34, 211, 238, 0.08)';
  ctx.fillRect(0, 2, 32, 18);
  ctx.fillStyle = '#13233a';
  ctx.fillRect(0, 7, 32, 8);
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(0, 7, 32, 2);
  ctx.fillStyle = '#0e7490';
  ctx.fillRect(0, 13, 32, 2);
  ctx.fillStyle = 'rgba(232, 121, 249, 0.5)';
  ctx.fillRect(5, 10, 4, 1);
  ctx.fillRect(22, 10, 5, 1);
  ctx.fillStyle = '#1f3a5c';
  ctx.fillRect(2, 15, 3, 5);
  ctx.fillRect(27, 15, 3, 5);
}

function drawSpike(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#3d4450';
  ctx.fillRect(2, 26, 28, 5);
  ctx.fillStyle = '#c9d1d9';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 3.5, 12);
    ctx.lineTo(x + 7, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.fillRect(x + 3, 16, 1, 8);
  }
}

function drawSpring(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // base
  ctx.fillStyle = '#4b5563';
  ctx.fillRect(3, 27, 26, 5);
  // coil
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(9, 26);
  ctx.lineTo(23, 23);
  ctx.lineTo(9, 20);
  ctx.lineTo(23, 17);
  ctx.stroke();
  // top plate
  ctx.fillStyle = '#ef476f';
  rounded(ctx, 4, 11, 24, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ff7a99';
  ctx.fillRect(6, 11, 20, 3);
}

function drawPlatform(ctx: Ctx): void {
  ctx.clearRect(0, 0, 96, 24);
  ctx.fillStyle = '#b07a3c';
  rounded(ctx, 0, 2, 96, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#d79a55';
  ctx.fillRect(2, 3, 92, 5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(2, 17, 92, 3);
  ctx.fillStyle = '#5d3d1c';
  [10, 48, 86].forEach((x) => {
    circle(ctx, x, 11, 2);
    ctx.fill();
  });
}

function drawPlatformNexus(ctx: Ctx): void {
  ctx.clearRect(0, 0, 96, 24);
  // Glow halo under the data block.
  ctx.fillStyle = 'rgba(34, 211, 238, 0.10)';
  rounded(ctx, 0, 5, 96, 16, 6);
  ctx.fill();

  ctx.fillStyle = '#13233a';
  rounded(ctx, 0, 2, 96, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(3, 2, 90, 2);
  ctx.fillStyle = '#0e7490';
  ctx.fillRect(3, 17, 90, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(3, 14, 90, 2);

  // Data cells + glitch accents.
  ctx.fillStyle = '#1f3a5c';
  [8, 30, 52, 74, 88].forEach((x) => ctx.fillRect(x, 8, 6, 4));
  ctx.fillStyle = 'rgba(232, 121, 249, 0.7)';
  ctx.fillRect(20, 8, 3, 2);
  ctx.fillRect(64, 10, 4, 2);
  ctx.fillStyle = 'rgba(163, 230, 53, 0.5)';
  ctx.fillRect(42, 9, 2, 2);
}

/* ------------------------------------------------------------------- items */

function drawCoin(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  circle(ctx, 12, 12, 10);
  ctx.fillStyle = '#c98a12';
  ctx.fill();
  circle(ctx, 12, 12, 8);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  circle(ctx, 12, 12, 5);
  ctx.fillStyle = '#f2b632';
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(9, 8, 3, Math.PI * 0.9, Math.PI * 1.7);
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#b8790a';
  ctx.fillRect(11, 7, 2, 10);
}

/** Security-key fragment: white core diamond, tinted per key id by the entity. */
function drawKey(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  // glow ring
  circle(ctx, 12, 12, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fill();
  // diamond body
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(12, 1);
  ctx.lineTo(21, 12);
  ctx.lineTo(12, 23);
  ctx.lineTo(3, 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(13,17,23,0.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // inner facet
  ctx.fillStyle = 'rgba(13,17,23,0.28)';
  ctx.beginPath();
  ctx.moveTo(12, 6);
  ctx.lineTo(17, 12);
  ctx.lineTo(12, 18);
  ctx.lineTo(7, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(12, 9);
  ctx.lineTo(14.5, 12);
  ctx.lineTo(12, 15);
  ctx.lineTo(9.5, 12);
  ctx.closePath();
  ctx.fill();
}

function drawGoal(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  // pole
  ctx.fillStyle = '#b9c2cc';
  ctx.fillRect(13, 6, 6, 90);
  ctx.fillStyle = '#e8eef4';
  ctx.fillRect(13, 6, 2, 90);
  // ball on top
  circle(ctx, 16, 6, 4);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  // flag
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(31, 18);
  ctx.lineTo(19, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff8ba5';
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(26, 14);
  ctx.lineTo(19, 18);
  ctx.closePath();
  ctx.fill();
}

/** ROOT-0 Engine terminal: red while locked, cyan/green once 3/3 keys are held. */
function drawTerminal(ctx: Ctx, unlocked: boolean): void {
  ctx.clearRect(0, 0, 32, 96);
  const accent = unlocked ? '#22d3ee' : '#ef4444';
  const accentSoft = unlocked ? 'rgba(34, 211, 238, 0.65)' : 'rgba(239, 68, 68, 0.65)';

  // Base + tower shell.
  ctx.fillStyle = '#1a2636';
  rounded(ctx, 2, 86, 28, 9, 3);
  ctx.fill();
  ctx.fillStyle = '#2c3e55';
  ctx.fillRect(4, 88, 24, 3);
  ctx.fillStyle = '#0f1a2a';
  rounded(ctx, 4, 8, 24, 80, 5);
  ctx.fill();
  ctx.strokeStyle = '#263b55';
  ctx.lineWidth = 1.5;
  rounded(ctx, 4, 8, 24, 80, 5);
  ctx.stroke();

  // Screen.
  ctx.fillStyle = '#05080d';
  ctx.fillRect(7, 16, 18, 26);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(7.5, 16.5, 17, 25);

  // Corrupted / restored scanlines.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = accentSoft;
    const width = 5 + ((i * 7) % 11);
    ctx.fillRect(9, 19 + i * 4, width, 2);
  }

  if (unlocked) {
    ctx.strokeStyle = '#7ef2d0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(11, 29);
    ctx.lineTo(15, 33);
    ctx.lineTo(22, 24);
    ctx.stroke();
  } else {
    // Padlock.
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(16, 27, 3.5, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    rounded(ctx, 11, 27, 10, 8, 2);
    ctx.fill();
    ctx.fillStyle = '#1a0b0b';
    ctx.fillRect(15, 29, 2, 3);
  }

  // Side vents + status plate.
  ctx.fillStyle = '#18283f';
  for (let i = 0; i < 5; i++) ctx.fillRect(6, 50 + i * 5, 3, 2);
  for (let i = 0; i < 5; i++) ctx.fillRect(23, 50 + i * 5, 3, 2);
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(8, 70, 16, 10);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  ctx.strokeRect(8.5, 70.5, 15, 9);
  ctx.fillStyle = accentSoft;
  ctx.fillRect(11, 73, 4, 1);
  ctx.fillRect(11, 76, 8, 1);

  // Antenna + top beacon.
  ctx.strokeStyle = '#3a465a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 8);
  ctx.lineTo(16, 3);
  ctx.stroke();
  circle(ctx, 16, 2, 2);
  ctx.fillStyle = accent;
  ctx.fill();
}

/** Patch Node: a small repairable console. Red = broken, cyan = patched. */
function drawPatchNode(ctx: Ctx, repaired: boolean): void {
  ctx.clearRect(0, 0, 32, 48);
  const accent = repaired ? '#22d3ee' : '#ef4444';
  const soft = repaired ? 'rgba(34, 211, 238, 0.55)' : 'rgba(239, 68, 68, 0.55)';

  // Base and pedestal.
  ctx.fillStyle = '#1a2636';
  rounded(ctx, 3, 40, 26, 8, 3);
  ctx.fill();
  ctx.fillStyle = '#2c3e55';
  ctx.fillRect(6, 42, 20, 2);
  ctx.fillStyle = '#13233a';
  rounded(ctx, 7, 12, 18, 30, 4);
  ctx.fill();
  ctx.strokeStyle = '#2c3e55';
  ctx.lineWidth = 1;
  rounded(ctx, 7, 12, 18, 30, 4);
  ctx.stroke();

  // Screen.
  ctx.fillStyle = '#05080d';
  ctx.fillRect(9, 16, 14, 15);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(9.5, 16.5, 13, 14);

  if (repaired) {
    ctx.strokeStyle = '#7ef2d0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(12, 24);
    ctx.lineTo(15, 27);
    ctx.lineTo(20, 20);
    ctx.stroke();
    // Repair sparkle.
    ctx.fillStyle = '#a3e635';
    ctx.fillRect(24, 15, 2, 2);
    ctx.fillRect(25, 19, 1, 1);
  } else {
    // Broken zig-zag / corrupted screen.
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(11, 19);
    ctx.lineTo(15, 23);
    ctx.lineTo(12, 26);
    ctx.lineTo(18, 29);
    ctx.stroke();
    ctx.fillStyle = soft;
    ctx.fillRect(17, 17, 3, 1);
    ctx.fillRect(13, 28, 2, 1);
  }

  // Side cable ports + antenna.
  ctx.fillStyle = '#18283f';
  ctx.fillRect(5, 32, 2, 7);
  ctx.fillRect(25, 32, 2, 7);
  ctx.strokeStyle = '#3a465a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 12);
  ctx.lineTo(16, 6);
  ctx.stroke();
  circle(ctx, 16, 5, 2);
  ctx.fillStyle = accent;
  ctx.fill();

  // Status strip under the screen.
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(10, 33, 12, 3);
  ctx.fillStyle = accent;
  ctx.fillRect(11, 34, repaired ? 10 : 4, 1);
}

/**
 * Repairable data bridge. Repeatable horizontally: only the top beam and a
 * short hanging glow are drawn, so stretching it still reads as a bridge.
 */
function drawPatchBridge(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // Top walkable beam.
  ctx.fillStyle = '#13233a';
  ctx.fillRect(0, 0, 32, 9);
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(0, 0, 32, 3);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.fillRect(1, 0, 30, 1);
  ctx.fillStyle = '#0e7490';
  ctx.fillRect(0, 7, 32, 2);

  // Data cells and hanging strands.
  ctx.fillStyle = '#1f3a5c';
  for (let x = 3; x < 32; x += 8) ctx.fillRect(x, 3, 3, 2);
  ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
  for (let x = 5; x < 32; x += 9) ctx.fillRect(x, 9, 1, 6);
  ctx.fillStyle = 'rgba(232, 121, 249, 0.55)';
  ctx.fillRect(12, 10, 2, 2);
  ctx.fillRect(25, 12, 1, 1);
}

function drawNpc(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // antenna
  ctx.strokeStyle = '#9fb4cc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 7);
  ctx.lineTo(16, 3);
  ctx.stroke();
  circle(ctx, 16, 3, 2);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  // body
  ctx.fillStyle = '#5aa9f2';
  rounded(ctx, 7, 7, 18, 20, 7);
  ctx.fill();
  ctx.fillStyle = '#8ac6ff';
  rounded(ctx, 9, 8, 14, 8, 5);
  ctx.fill();
  // visor
  ctx.fillStyle = '#122030';
  rounded(ctx, 9, 14, 14, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#7ef2d0';
  circle(ctx, 13, 17, 1.6);
  ctx.fill();
  circle(ctx, 19, 17, 1.6);
  ctx.fill();
  // feet
  ctx.fillStyle = '#2f5f8f';
  rounded(ctx, 8, 26, 6, 4, 2);
  ctx.fill();
  rounded(ctx, 18, 26, 6, 4, 2);
  ctx.fill();
}

function drawWalker(ctx: Ctx): void {
  // two 32×32 frames side by side
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, squash: number, footShift: number) => {
    const h = 18 + squash;
    const top = 30 - h;
    ctx.fillStyle = '#65a30d';
    rounded(ctx, ox + 6, top, 20, h, 8);
    ctx.fill();
    ctx.fillStyle = '#a3e635';
    rounded(ctx, ox + 8, top + 2, 16, 7, 5);
    ctx.fill();

    // eyes
    ctx.fillStyle = '#ffffff';
    circle(ctx, ox + 12, top + 8, 3);
    ctx.fill();
    circle(ctx, ox + 20, top + 8, 3);
    ctx.fill();
    ctx.fillStyle = '#241a12';
    circle(ctx, ox + 12.8, top + 8.4, 1.4);
    ctx.fill();
    circle(ctx, ox + 20.8, top + 8.4, 1.4);
    ctx.fill();

    // feet
    ctx.fillStyle = '#365314';
    rounded(ctx, ox + 7 + footShift, 27, 7, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 18 - footShift, 27, 7, 4, 2);
    ctx.fill();
  };
  frame(0, 0, 1);
  frame(32, 2, -1);
}

function drawHero(ctx: Ctx): void {
  const ink = '#0d1526';
  const body = '#2e4a73'; // jacket — lightened premium pass so it reads on navy
  const bodyDark = '#1b2b47';
  const scarf = '#22d3ee'; // cyan tech trim / chest light
  const shoe = '#111827';
  const skin = '#f2c29b';
  const hair = '#2b2033';

  const drawFrame = (index: number) => {
    const ox = index * HERO_FRAME_SIZE;
    ctx.save();
    ctx.clearRect(ox, 0, 32, 32);

    const isRun = index >= 1 && index <= 4;
    const phase = isRun ? index - 1 : 0;
    let bob = isRun && phase % 2 === 1 ? 1 : 0;
    if (index === 8) bob = 2; // land: crouched compression
    const hurt = index === 7;

    let footA = 26;
    let footB = 26;
    let offA = -6;
    let offB = 2;

    if (isRun) {
      const swing = [0, 2, 0, -2][phase] ?? 0;
      const lift = [0, 1, 0, 1][phase] ?? 0;
      offA = -6 + swing;
      offB = 2 - swing;
      footA = 26 - lift;
      footB = 26 - (1 - lift);
    } else if (index === 5) {
      // jump: feet tucked
      footA = 24;
      footB = 24;
      offA = -5;
      offB = 1;
    } else if (index === 6) {
      // fall: feet spread
      offA = -8;
      offB = 4;
    } else if (hurt) {
      footA = 25;
      footB = 25;
      offA = -8;
      offB = 4;
    } else if (index === 8) {
      // land: feet planted wide, knees bent
      footA = 27;
      footB = 27;
      offA = -8;
      offB = 4;
    }

    // backpack with glowing cell (drawn behind the jacket, peeks at the back)
    ctx.fillStyle = '#0e7490';
    rounded(ctx, ox + 5, 11 + bob, 5, 12, 2);
    ctx.fill();
    ctx.fillStyle = '#67e8f9';
    ctx.fillRect(ox + 6, 13 + bob, 3, 3);

    // shoes
    ctx.fillStyle = shoe;
    rounded(ctx, ox + 16 + offA, footA, 6, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 16 + offB, footB, 6, 4, 2);
    ctx.fill();

    // body
    ctx.fillStyle = body;
    rounded(ctx, ox + 8, 7 + bob, 16, 20, 7);
    ctx.fill();
    ctx.fillStyle = bodyDark;
    rounded(ctx, ox + 8, 21 + bob, 16, 6, 5);
    ctx.fill();

    // scarf
    ctx.fillStyle = scarf;
    rounded(ctx, ox + 8, 16 + bob, 16, 4, 2);
    ctx.fill();
    ctx.fillRect(ox + 21, 18 + bob, 5, 3);

    // jacket zipper + chest light (below the cyan trim stripe)
    ctx.fillStyle = '#67e8f9';
    ctx.fillRect(ox + 15, 20 + bob, 2, 6);
    ctx.fillStyle = scarf;
    ctx.fillRect(ox + 11, 21 + bob, 3, 2);

    // face + swept hair over the top of the head area
    ctx.fillStyle = skin;
    rounded(ctx, ox + 11, 10 + bob, 12, 7, 3);
    ctx.fill();
    ctx.fillStyle = hair;
    rounded(ctx, ox + 10, 6 + bob, 14, 6, 3);
    ctx.fill();
    ctx.fillRect(ox + 10, 10 + bob, 4, 4); // side sweep
    ctx.fillStyle = '#14b8a6';
    ctx.fillRect(ox + 18, 7 + bob, 3, 4); // signature teal hair streak

    // eyes
    ctx.fillStyle = '#ffffff';
    circle(ctx, ox + 13, 12.5 + bob, 2.3);
    ctx.fill();
    circle(ctx, ox + 20, 12.5 + bob, 2.3);
    ctx.fill();

    if (hurt) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      [13, 20].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(ox + x - 1.6, 11 + bob);
        ctx.lineTo(ox + x + 1.6, 14.2 + bob);
        ctx.moveTo(ox + x + 1.6, 11 + bob);
        ctx.lineTo(ox + x - 1.6, 14.2 + bob);
        ctx.stroke();
      });
    } else if (index === 11) {
      // blink: closed-eye lines
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      [13, 20].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(ox + x - 2, 13 + bob);
        ctx.lineTo(ox + x + 2, 13 + bob);
        ctx.stroke();
      });
    } else {
      ctx.fillStyle = ink;
      circle(ctx, ox + 14, 13.2 + bob, 1.3);
      ctx.fill();
      circle(ctx, ox + 21, 13.2 + bob, 1.3);
      ctx.fill();
    }

    // arms (+ glowing wrist device on the front arm)
    ctx.fillStyle = body;
    if (index === 5) {
      rounded(ctx, ox + 5, 10 + bob, 4, 8, 2);
      ctx.fill();
    } else if (index === 9) {
      // patch: front arm extended forward toward the terminal
      rounded(ctx, ox + 5, 15 + bob, 4, 7, 2);
      ctx.fill();
      rounded(ctx, ox + 22, 15 + bob, 8, 3, 1);
      ctx.fill();
      ctx.fillStyle = '#67e8f9';
      circle(ctx, ox + 29, 16.5 + bob, 1.8);
      ctx.fill();
    } else if (index === 10) {
      // victory: front arm raised
      rounded(ctx, ox + 5, 15 + bob, 4, 7, 2);
      ctx.fill();
      rounded(ctx, ox + 23, 7 + bob, 4, 10, 2);
      ctx.fill();
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(ox + 24, 6 + bob, 2, 2);
    } else {
      rounded(ctx, ox + 5, 15 + bob, 4, 7, 2);
      ctx.fill();
      rounded(ctx, ox + 23, 15 + bob, 4, 7, 2);
      ctx.fill();
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(ox + 24, 20 + bob, 3, 3); // wrist-comp screen
    }

    // cyan rim-light along the jacket's top edge (premium readability pass)
    ctx.fillStyle = 'rgba(103,232,249,0.85)';
    ctx.fillRect(ox + 10, 8 + bob, 12, 1);

    // outline
    ctx.strokeStyle = 'rgba(36, 26, 18, 0.55)';
    ctx.lineWidth = 1;
    rounded(ctx, ox + 8, 7 + bob, 16, 20, 7);
    ctx.stroke();

    ctx.restore();
  };

  for (let i = 0; i < HERO_FRAME_COUNT; i++) drawFrame(i);
}

/** CODE SHIFT debug platform slab: cyan circuit plate, bright when solid. */
function drawDebugPlatform(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 16);
  ctx.fillStyle = '#164e63';
  rounded(ctx, 0, 2, 32, 12, 3);
  ctx.fill();
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(0, 2, 32, 2);
  ctx.fillStyle = '#67e8f9';
  ctx.fillRect(4, 8, 3, 3);
  ctx.fillRect(14, 8, 3, 3);
  ctx.fillRect(24, 8, 3, 3);
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 13, 32, 1);
}

/** CODE SHIFT debug hazard: corrupted violet shards on a dark base. */
function drawDebugHazard(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#3b1226';
  ctx.fillRect(1, 26, 30, 6);
  const shard = (x: number, h: number, c: string): void => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x, 28);
    ctx.lineTo(x + 4, 28 - h);
    ctx.lineTo(x + 8, 28);
    ctx.closePath();
    ctx.fill();
  };
  shard(2, 18, '#e879f9');
  shard(12, 24, '#f0abfc');
  shard(22, 15, '#c026d3');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(15, 6, 2, 3);
}

/** ROOT-0: angular rogue-AI core guardian — fins, visor slit, diamond core. */
function drawRoot0(ctx: Ctx): void {
  ctx.clearRect(0, 0, 128, 160);
  const cx = 64;
  // side fins (original silhouette)
  ctx.fillStyle = '#241a3d';
  ctx.beginPath(); ctx.moveTo(cx - 24, 30); ctx.lineTo(cx - 58, 6); ctx.lineTo(cx - 52, 44); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx + 24, 30); ctx.lineTo(cx + 58, 6); ctx.lineTo(cx + 52, 44); ctx.closePath(); ctx.fill();
  // angular helmet
  ctx.fillStyle = '#2b2340';
  ctx.beginPath();
  ctx.moveTo(cx - 34, 18); ctx.lineTo(cx + 34, 18); ctx.lineTo(cx + 28, 74); ctx.lineTo(cx + 10, 88);
  ctx.lineTo(cx - 10, 88); ctx.lineTo(cx - 28, 74); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3d3159';
  ctx.beginPath();
  ctx.moveTo(cx - 26, 24); ctx.lineTo(cx + 26, 24); ctx.lineTo(cx + 22, 68); ctx.lineTo(cx - 22, 68);
  ctx.closePath(); ctx.fill();
  // crown antenna + tip light
  ctx.fillRect(cx - 2, 2, 4, 18);
  ctx.fillStyle = '#e879f9';
  ctx.fillRect(cx - 3, 0, 6, 6);
  // horizontal visor slit (magenta)
  ctx.fillStyle = '#f0abfc';
  ctx.fillRect(cx - 24, 48, 48, 6);
  ctx.fillStyle = 'rgba(240,171,252,0.35)';
  ctx.fillRect(cx - 28, 51, 56, 3);
  // jaw vents
  ctx.fillStyle = '#171126';
  ctx.fillRect(cx - 12, 74, 24, 4);
  // torso: tapered armor with diamond core
  ctx.fillStyle = '#241a3d';
  ctx.beginPath();
  ctx.moveTo(cx - 30, 92); ctx.lineTo(cx + 30, 92); ctx.lineTo(cx + 22, 152); ctx.lineTo(cx - 22, 152);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,6,24,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 28, 112); ctx.lineTo(cx + 28, 112); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 25, 132); ctx.lineTo(cx + 25, 132); ctx.stroke();
  // diamond core (magenta)
  ctx.fillStyle = '#c026d3';
  ctx.beginPath();
  ctx.moveTo(cx, 100); ctx.lineTo(cx + 12, 118); ctx.lineTo(cx, 136); ctx.lineTo(cx - 12, 118);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f5d0fe';
  ctx.beginPath();
  ctx.moveTo(cx, 108); ctx.lineTo(cx + 6, 118); ctx.lineTo(cx, 128); ctx.lineTo(cx - 6, 118);
  ctx.closePath(); ctx.fill();
}

/** NEURAL portrait: abstract holographic AI face in cyan scan rings. */
function drawNeuralAvatar(ctx: Ctx): void {
  const cx = 48;
  const cy = 48;
  ctx.clearRect(0, 0, 96, 96);
  // outer scanning rings
  ctx.strokeStyle = 'rgba(34,211,238,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(34,211,238,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 45, Math.PI * 0.15, Math.PI * 0.8); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 45, Math.PI * 1.15, Math.PI * 1.8); ctx.stroke();
  // face core
  const grad = ctx.createRadialGradient(cx, cy - 6, 4, cx, cy, 30);
  grad.addColorStop(0, 'rgba(165,243,252,0.95)');
  grad.addColorStop(0.6, 'rgba(34,211,238,0.55)');
  grad.addColorStop(1, 'rgba(34,211,238,0.08)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(cx, cy, 27, 0, Math.PI * 2); ctx.fill();
  // calm eyes + small mouth arc (friendly, abstract)
  ctx.strokeStyle = '#06202b';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx - 10, cy - 4, 4, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx + 10, cy - 4, 4, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy + 6, 7, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  // scan lines + a single magenta glitch tick
  ctx.fillStyle = 'rgba(6,32,43,0.35)';
  for (let y = cy - 20; y <= cy + 20; y += 8) ctx.fillRect(cx - 26, y, 52, 1);
  ctx.fillStyle = 'rgba(232,121,249,0.85)';
  ctx.fillRect(cx + 18, cy - 30, 12, 3);
  ctx.fillRect(cx - 34, cy + 12, 9, 2);
}

/** Original antagonist hologram: armored silhouette, violet/green energy. */
function drawAntagonist(ctx: Ctx): void {
  ctx.clearRect(0, 0, 128, 192);
  const cx = 64;
  // shoulders / torso armor
  ctx.fillStyle = '#1b2432';
  ctx.beginPath();
  ctx.moveTo(cx - 44, 192); ctx.lineTo(cx - 38, 104); ctx.lineTo(cx - 16, 84);
  ctx.lineTo(cx + 16, 84); ctx.lineTo(cx + 38, 104); ctx.lineTo(cx + 44, 192);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a3648';
  ctx.beginPath();
  ctx.moveTo(cx - 34, 192); ctx.lineTo(cx - 28, 112); ctx.lineTo(cx - 10, 96);
  ctx.lineTo(cx + 10, 96); ctx.lineTo(cx + 28, 112); ctx.lineTo(cx + 34, 192);
  ctx.closePath(); ctx.fill();
  // pauldrons + segmented chest plates (premium character detail pass)
  ctx.fillStyle = '#3b4c66';
  ctx.beginPath(); ctx.arc(cx - 36, 104, 15, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 36, 104, 15, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
  ctx.strokeStyle = 'rgba(10,16,28,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 26, 122); ctx.lineTo(cx + 26, 122); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 30, 152); ctx.lineTo(cx + 30, 152); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 32, 176); ctx.lineTo(cx + 32, 176); ctx.stroke();
  // helmet: smooth oval dome distinct from any franchise design
  ctx.fillStyle = '#232f42';
  ctx.beginPath(); ctx.ellipse(cx, 52, 30, 42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31415a';
  ctx.beginPath(); ctx.ellipse(cx - 4, 44, 20, 30, 0, 0, Math.PI * 2); ctx.fill();
  // helmet center ridge + jaw guard
  ctx.fillStyle = '#46587a';
  ctx.fillRect(cx - 3, 12, 6, 34);
  ctx.fillStyle = '#1b2432';
  ctx.beginPath();
  ctx.moveTo(cx - 18, 72); ctx.lineTo(cx + 18, 72); ctx.lineTo(cx + 10, 90); ctx.lineTo(cx - 10, 90);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(167,139,250,0.5)';
  ctx.fillRect(cx - 18, 70, 36, 2);
  // glowing vertical-split eye slit (violet)
  ctx.fillStyle = '#a78bfa';
  ctx.fillRect(cx - 2, 44, 4, 22);
  ctx.fillStyle = 'rgba(167,139,250,0.35)';
  ctx.fillRect(cx - 5, 44, 2, 22);
  ctx.fillRect(cx + 3, 44, 2, 22);
  // chest energy core (toxic green)
  ctx.fillStyle = '#65a30d';
  ctx.beginPath(); ctx.arc(cx, 138, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#bef264';
  ctx.beginPath(); ctx.arc(cx, 138, 5, 0, Math.PI * 2); ctx.fill();
  // energy cracks running from the core
  ctx.strokeStyle = 'rgba(163,230,53,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx, 149); ctx.lineTo(cx - 14, 168); ctx.lineTo(cx - 8, 182); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, 149); ctx.lineTo(cx + 16, 166); ctx.lineTo(cx + 10, 180); ctx.stroke();
  // hologram scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (let y = 8; y < 192; y += 6) ctx.fillRect(cx - 46, y, 92, 1);
}

/* ------------------------------------------------------------------- entry */

export function createGameTextures(scene: Phaser.Scene): void {
  makeCanvas(scene, TEX.tileDirt, 32, 32, drawDirt);
  makeCanvas(scene, TEX.tileGrass, 32, 32, drawGrassTop);
  makeCanvas(scene, TEX.tileOneway, 32, 32, drawOneway);
  makeCanvas(scene, TEX.tileNexusDirt, 32, 32, drawNexusDirt);
  makeCanvas(scene, TEX.tileNexusTop, 32, 32, drawNexusTop);
  makeCanvas(scene, TEX.tileNexusOneway, 32, 32, drawNexusOneway);
  makeCanvas(scene, TEX.spike, 32, 32, drawSpike);
  makeCanvas(scene, TEX.spring, 32, 32, drawSpring);
  makeCanvas(scene, TEX.platform, 96, 24, drawPlatform);
  makeCanvas(scene, TEX.platformNexus, 96, 24, drawPlatformNexus);
  makeCanvas(scene, TEX.terminalLocked, 32, 96, (ctx) => drawTerminal(ctx, false));
  makeCanvas(scene, TEX.terminalUnlocked, 32, 96, (ctx) => drawTerminal(ctx, true));
  makeCanvas(scene, TEX.patchNodeOff, 32, 48, (ctx) => drawPatchNode(ctx, false));
  makeCanvas(scene, TEX.patchNodeOn, 32, 48, (ctx) => drawPatchNode(ctx, true));
  makeCanvas(scene, TEX.patchBridge, 32, 32, drawPatchBridge);
  makeCanvas(scene, TEX.coin, 24, 24, drawCoin);
  makeCanvas(scene, TEX.key, 24, 24, drawKey);
  makeCanvas(scene, TEX.goal, 32, 96, drawGoal);
  makeCanvas(scene, TEX.npc, 32, 32, drawNpc);
  makeCanvas(scene, TEX.debugPlatform, 32, 16, drawDebugPlatform);
  makeCanvas(scene, TEX.debugHazard, 32, 32, drawDebugHazard);
  makeCanvas(scene, TEX.neuralAvatar, 96, 96, drawNeuralAvatar);
  makeCanvas(scene, TEX.antagonist, 128, 192, drawAntagonist);
  makeCanvas(scene, TEX.root0, 128, 160, drawRoot0);
  makeCanvas(scene, TEX.walker, 64, 32, drawWalker);
  makeCanvas(scene, TEX.particle, 8, 8, (ctx) => {
    circle(ctx, 4, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

  // Hero and walker are strips, so we slice them into frames manually.
  makeCanvas(scene, TEX.hero, HERO_FRAME_SIZE * HERO_FRAME_COUNT, HERO_FRAME_SIZE, (ctx) => {
    drawHero(ctx);
  });
  addStripFrames(scene, TEX.hero, HERO_FRAME_COUNT, HERO_FRAME_SIZE);

  addStripFrames(scene, TEX.walker, 2, 32);
}

function addStripFrames(scene: Phaser.Scene, key: string, count: number, size: number): void {
  const texture = scene.textures.get(key);
  if (texture.frameTotal > 1) return;
  for (let i = 0; i < count; i++) {
    texture.add(i, 0, i * size, 0, size, size);
  }
}
