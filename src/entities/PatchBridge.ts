import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export interface PatchBridgeOptions {
  linkId: string;
  /** Width in tiles. */
  width: number;
}

/**
 * A broken data bridge opened by a linked Patch Node.
 *
 * It starts as a faint hologram with its static body disabled, so the player
 * can see where the bridge *will* be without being able to walk on it. When
 * the linked node is patched, the body enables and the beam fades in.
 */
export class PatchBridge extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly linkId: string;
  repaired = false;

  constructor(scene: GameScene, x: number, y: number, options: PatchBridgeOptions) {
    super(scene, x, y, TEX.patchBridge);
    this.linkId = options.linkId;
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDisplaySize(options.width * GAME.TILE_SIZE, GAME.TILE_SIZE);
    this.setDepth(DEPTH.tiles + 1);
    this.setAlpha(0.14);
    this.setTint(0x8aa4c4);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(options.width * GAME.TILE_SIZE, GAME.TILE_SIZE);
    this.body.enable = false;
    scene.groups.bridges.add(this);
  }

  /** Bring the bridge online. Returns false when already repaired.
   *  `delayMs` staggers multiple linked tiles; collision enables mid-sweep. */
  repair(delayMs = 0): boolean {
    if (this.repaired) return false;
    this.repaired = true;
    this.clearTint();

    const widthPx = this.displayWidth;
    const left = this.x - widthPx / 2;
    // Energy scan bar sweeps left → right across the hologram.
    const scan = this.scene.add
      .rectangle(left + 4, this.y - GAME.TILE_SIZE / 2, 5, GAME.TILE_SIZE * 0.9, 0x7ef2d0, 0.95)
      .setDepth(DEPTH.tiles + 3);
    this.scene.tweens.add({
      targets: scan,
      x: left + widthPx - 4,
      duration: 300,
      delay: delayMs,
      ease: 'Quad.easeOut',
      onComplete: () => scan.destroy(),
    });

    // Collision comes online as the sweep passes the midpoint.
    this.scene.time.delayedCall(delayMs + 140, () => {
      this.body.enable = true;
    });
    this.scene.tweens.add({
      targets: this,
      alpha: 1,
      duration: 240,
      delay: delayMs + 110,
      ease: 'Quad.easeOut',
    });
    // A short bright pulse shows the new collision surface.
    this.scene.tweens.add({
      targets: this,
      scaleY: 1.14,
      duration: 110,
      delay: delayMs + 140,
      yoyo: true,
      ease: 'Sine.easeOut',
    });
    return true;
  }
}
