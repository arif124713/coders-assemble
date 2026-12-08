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

  /** Bring the bridge online. Returns false when already repaired. */
  repair(): boolean {
    if (this.repaired) return false;
    this.repaired = true;
    this.body.enable = true;
    this.clearTint();
    this.scene.tweens.add({
      targets: this,
      alpha: 1,
      duration: 260,
      ease: 'Quad.easeOut',
    });
    // A short bright pulse shows the new collision surface.
    this.scene.tweens.add({
      targets: this,
      scaleY: 1.14,
      duration: 110,
      yoyo: true,
      ease: 'Sine.easeOut',
    });
    return true;
  }
}
