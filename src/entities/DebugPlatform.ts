import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * A platform that only exists in Debug Mode (CODE SHIFT).
 *
 * Normal mode: faint hologram, no collision. Debug mode: solid + opaque.
 * Visibility and body state are only ever changed together in setDebug(),
 * driven by GameScene's single CodeShift authority.
 */
export class DebugPlatform extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  /** Set once the player touches it in Debug Mode (secret accounting). */
  secretTouched = false;

  constructor(scene: GameScene, x: number, y: number, widthTiles: number) {
    super(scene, x, y, TEX.debugPlatform);
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDisplaySize(widthTiles * GAME.TILE_SIZE, 16);
    this.setDepth(DEPTH.tiles + 1);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(widthTiles * GAME.TILE_SIZE, 16);
    this.body.setOffset(0, 0);
    this.body.enable = false;
    this.setAlpha(0.16).setTint(0x22d3ee);
    scene.groups.debugPlatforms.add(this);
  }

  /** Apply a reality state to collision + visibility atomically. */
  setReality(on: boolean): void {
    this.body.enable = on;
    if (on) {
      this.clearTint();
      this.setAlpha(1);
    } else {
      this.setTint(0x22d3ee);
      this.setAlpha(0.16);
    }
  }
}
