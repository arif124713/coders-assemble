import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { reducedMotionEnabled, trackAmbientTween } from '@/core/sfx';
import { seededRandom } from '@/utils/math';
import type { Theme } from '@/types';

/**
 * Cheap parallax backdrop: three layers of shapes at different scroll factors.
 * No textures, no assets. Swap in tile sprites if you want a richer look.
 */
export function createBackground(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  scene.cameras.main.setBackgroundColor(theme.sky);

  if (theme.tileStyle === 'nexus') {
    createNexusBackground(scene, theme, widthPx);
    return;
  }

  // Sun / moon, pinned to the camera.
  const sun = scene.add
    .graphics()
    .setScrollFactor(0)
    .setDepth(DEPTH.hills - 1);
  sun.fillStyle(0xffffff, 0.18);
  sun.fillCircle(GAME.WIDTH - 150, 110, 80);
  sun.fillStyle(0xffffff, 0.3);
  sun.fillCircle(GAME.WIDTH - 150, 110, 52);

  const farWidth = widthPx * 0.25 + GAME.WIDTH;
  const far = scene.add.graphics().setScrollFactor(0.25).setDepth(DEPTH.hills);
  far.fillStyle(theme.hillFar, 1);
  for (let x = -80; x < farWidth + 200; x += 180) {
    far.fillEllipse(x, GAME.HEIGHT - 6, 340, 220);
  }

  const nearWidth = widthPx * 0.45 + GAME.WIDTH;
  const near = scene.add
    .graphics()
    .setScrollFactor(0.45)
    .setDepth(DEPTH.hills + 1);
  near.fillStyle(theme.hillNear, 1);
  for (let x = 40; x < nearWidth + 200; x += 240) {
    near.fillEllipse(x, GAME.HEIGHT + 18, 420, 210);
  }

  const cloudWidth = widthPx * 0.1 + GAME.WIDTH;
  const clouds = scene.add.graphics().setScrollFactor(0.1).setDepth(DEPTH.clouds);
  clouds.fillStyle(theme.cloud, 0.75);
  let seed = 3;
  for (let x = 0; x < cloudWidth + 300; x += 260) {
    const y = 70 + ((seed = (seed * 7 + 5) % 11) / 11) * 110;
    clouds.fillEllipse(x, y, 150, 34);
    clouds.fillEllipse(x + 50, y - 12, 100, 30);
  }
}

/**
 * Corrupted Nexus backdrop: a digital skyline instead of the starter's meadow.
 * Everything is drawn with Graphics, so there are still no external assets.
 */
function createNexusBackground(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  const rand = seededRandom(31);
  const calm = reducedMotionEnabled(); // reduced-motion: static dressing, no pulses
  // Fresh ambient list per backdrop: stale tweens from prior scenes are
  // dropped instead of accumulating in the shared registry.
  try {
    scene.registry.set('decodify.ambientTweens', []);
  } catch {
    // Registry unavailable — tracking is best-effort.
  }
  const addAmbient = (cfg: Phaser.Types.Tweens.TweenBuilderConfig): Phaser.Tweens.Tween =>
    trackAmbientTween(scene, scene.tweens.add(cfg));

  // Star/data motes.
  const starWidth = widthPx * 0.12 + GAME.WIDTH;
  const stars = scene.add.graphics().setScrollFactor(0.08).setDepth(DEPTH.clouds - 1);
  for (let i = 0; i < 130; i++) {
    const x = rand() * starWidth;
    const y = rand() * (GAME.HEIGHT - 60);
    const radius = rand() < 0.82 ? 1 : 2;
    const alpha = 0.18 + rand() * 0.5;
    stars.fillStyle(rand() < 0.12 ? 0xe879f9 : 0x9fe8ff, alpha);
    stars.fillCircle(x, y, radius);
  }

  // Faint perspective grid behind the playfield.
  const gridWidth = widthPx * 0.2 + GAME.WIDTH;
  const grid = scene.add.graphics().setScrollFactor(0.2).setDepth(DEPTH.hills - 2);
  grid.lineStyle(1, theme.accent, 0.055);
  for (let x = 0; x < gridWidth; x += 64) grid.lineBetween(x, 0, x, GAME.HEIGHT);
  for (let y = 0; y < GAME.HEIGHT; y += 54) grid.lineBetween(0, y, gridWidth, y);
  grid.lineStyle(1, 0xe879f9, 0.035);
  for (let x = 32; x < gridWidth; x += 256) grid.lineBetween(x, 0, x, GAME.HEIGHT);

  // Fractured portal ring on the right third.
  const ring = scene.add.graphics().setScrollFactor(0.12).setDepth(DEPTH.clouds);
  ring.lineStyle(3, theme.accent, 0.2);
  ring.strokeCircle(GAME.WIDTH - 150, 112, 78);
  ring.lineStyle(1, theme.accent, 0.12);
  ring.strokeCircle(GAME.WIDTH - 150, 112, 92);
  ring.lineStyle(2, 0xe879f9, 0.14);
  ring.beginPath();
  ring.arc(GAME.WIDTH - 150, 112, 78, Math.PI * 0.15, Math.PI * 0.55);
  ring.strokePath();
  ring.fillStyle(0xffffff, 0.05);
  ring.fillCircle(GAME.WIDTH - 150, 112, 52);

  // Distant server towers.
  const towerWidth = widthPx * 0.35 + GAME.WIDTH;
  const towers = scene.add.graphics().setScrollFactor(0.35).setDepth(DEPTH.hills + 1);
  for (let x = -20; x < towerWidth; x += 150 + rand() * 90) {
    const height = 70 + rand() * 150;
    const width = 54 + rand() * 48;
    const top = GAME.HEIGHT - height;
    towers.fillStyle(0x0b1728, 0.9);
    towers.fillRect(x, top, width, height);
    towers.fillStyle(0x16263f, 0.9);
    towers.fillRect(x + 4, top + 4, width - 8, height - 4);
    towers.fillStyle(theme.accent, 0.14);
    towers.fillRect(x, top, width, 2);

    for (let wy = top + 14; wy < GAME.HEIGHT - 12; wy += 18) {
      for (let wx = x + 9; wx < x + width - 8; wx += 14) {
        if (rand() < 0.28) {
          towers.fillStyle(rand() < 0.2 ? 0xe879f9 : theme.accent, 0.18 + rand() * 0.2);
          towers.fillRect(wx, wy, 3, 2);
        }
      }
    }
  }

  // Theme-branched dressing: L1 gets pulsing relay beacons, L2 rising
  // packet streams (accent magenta = network theme). Geometry untouched.
  const isNetwork = theme.accent === 0xe879f9;
  if (isNetwork) {
    for (let i = 0; i < 12; i++) {
      const stream = scene.add
        .rectangle(rand() * towerWidth, 80 + rand() * (GAME.HEIGHT - 180), 3, 34 + rand() * 54,
          rand() < 0.4 ? 0xe879f9 : theme.accent, 0.5)
        .setScrollFactor(0.3)
        .setDepth(DEPTH.clouds);
      if (!calm) addAmbient({
        targets: stream,
        y: stream.y - 46,
        alpha: 0.2,
        duration: 1500 + rand() * 1400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  } else {
    const beacons = scene.add.graphics().setScrollFactor(0.35).setDepth(DEPTH.hills + 2);
    for (let bx = 120; bx < towerWidth; bx += 320) {
      beacons.fillStyle(theme.accent, 0.9);
      beacons.fillCircle(bx, 118, 4);
      beacons.fillStyle(theme.accent, 0.25);
      beacons.fillCircle(bx, 118, 10);
      beacons.lineStyle(2, 0x16263f, 0.9);
      beacons.lineBetween(bx, 122, bx, 168);
    }
    if (!calm) addAmbient({
      targets: beacons,
      alpha: 0.35,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  // Toxic-green / magenta glitch bars.
  const glitchWidth = widthPx * 0.55 + GAME.WIDTH;
  const glitch = scene.add.graphics().setScrollFactor(0.55).setDepth(DEPTH.clouds + 1);
  for (let i = 0; i < 26; i++) {
    const x = rand() * glitchWidth;
    const y = 30 + rand() * (GAME.HEIGHT - 120);
    const width = 18 + rand() * 90;
    glitch.fillStyle(rand() < 0.4 ? 0xa3e635 : 0xe879f9, 0.08 + rand() * 0.12);
    glitch.fillRect(x, y, width, rand() < 0.3 ? 2 : 1);
  }

  // Rotating portal arc segment (drawn around its own origin so the tween
  // spins it in place, slowly, without per-frame work).
  const arc = scene.add
    .graphics()
    .setScrollFactor(0.12)
    .setDepth(DEPTH.clouds)
    .setPosition(GAME.WIDTH - 150, 112);
  arc.lineStyle(3, theme.accent, 0.35);
  arc.beginPath();
  arc.arc(0, 0, 86, Math.PI * 0.1, Math.PI * 0.55);
  arc.strokePath();
  arc.lineStyle(2, 0xe879f9, 0.3);
  arc.beginPath();
  arc.arc(0, 0, 98, Math.PI * 1.2, Math.PI * 1.5);
  arc.strokePath();
  if (!calm) addAmbient({
    targets: arc,
    rotation: Math.PI * 2,
    duration: 16000,
    repeat: -1,
    ease: 'Linear',
  });

  // Floating data fragments (pooled, capped, gentle bobbing tweens).
  for (let i = 0; i < 14; i++) {
    const size = 3 + rand() * 6;
    const color = rand() < 0.25 ? 0xe879f9 : theme.accent;
    const frag = scene.add
      .rectangle(rand() * glitchWidth, 60 + rand() * (GAME.HEIGHT - 160), size, size * 0.6, color, 0.35 + rand() * 0.3)
      .setScrollFactor(0.3 + rand() * 0.25)
      .setDepth(DEPTH.clouds);
    if (!calm) addAmbient({
      targets: frag,
      y: frag.y + (8 + rand() * 16),
      alpha: 0.15,
      duration: 1600 + rand() * 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}
