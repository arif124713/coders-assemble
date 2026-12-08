import Phaser from 'phaser';

/**
 * Sci-fi corner brackets for panels (HUD bars, pause/result cards).
 * Visual only: draws four L-shaped corners around a rectangle.
 */
export function addCornerBrackets(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  color = 0x22d3ee,
  depth = 0,
): Phaser.GameObjects.Graphics {
  const len = 14;
  const g = scene.add.graphics().setDepth(depth);
  g.lineStyle(2, color, 0.9);
  const x2 = x + width;
  const y2 = y + height;
  // top-left
  g.beginPath(); g.moveTo(x, y + len); g.lineTo(x, y); g.lineTo(x + len, y); g.strokePath();
  // top-right
  g.beginPath(); g.moveTo(x2 - len, y); g.lineTo(x2, y); g.lineTo(x2, y + len); g.strokePath();
  // bottom-right
  g.beginPath(); g.moveTo(x2, y2 - len); g.lineTo(x2, y2); g.lineTo(x2 - len, y2); g.strokePath();
  // bottom-left
  g.beginPath(); g.moveTo(x + len, y2); g.lineTo(x, y2); g.lineTo(x, y2 - len); g.strokePath();
  return g;
}
