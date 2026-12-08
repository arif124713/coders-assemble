import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { reducedMotionEnabled } from '@/core/sfx';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Safe Commit — the campaign checkpoint.
 *
 * Touching the dormant terminal activates it. After activation, a death in the
 * current level respawns the player here instead of restarting the whole
 * stage, so repaired bridges and collected keys are not lost. Restarting the
 * level manually (R / pause menu) still starts clean.
 */
export class Checkpoint extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  activated = false;
  private label: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.terminalLocked);
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDepth(DEPTH.items);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    // Cover the lower console, not the floating label above it.
    this.body.setSize(30, 64);
    this.body.setOffset(1, 32);
    scene.groups.checkpoints.add(this);

    this.label = scene.add
      .text(this.x, this.y - 100, 'SAFE COMMIT', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#ff8a8a',
        backgroundColor: '#0b1220cc',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.items + 1);

    this.once('destroy', () => this.label.destroy());
  }

  /** Activate once. Returns false when it is already online. */
  activate(): boolean {
    if (this.activated) return false;
    this.activated = true;
    this.setTexture(TEX.terminalUnlocked);
    this.label.setColor('#7ef2d0');
    if (!reducedMotionEnabled()) {
      this.scene.tweens.add({
        targets: this,
        scaleX: 1.08,
        scaleY: 0.94,
        duration: 100,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
      this.scene.tweens.add({
        targets: this,
        alpha: { from: 0.65, to: 1 },
        duration: 260,
        ease: 'Quad.easeOut',
      });
    }
    return true;
  }
}
