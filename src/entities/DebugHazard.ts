import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * A corrupted hazard that is only dangerous in Normal Mode.
 *
 * CODE SHIFT (Debug Mode) disables it: collision off and dimmed, so the
 * debug route through it is safe. Visibility and body state change
 * together in setDebug(), driven by GameScene's single authority.
 */
export class DebugHazard extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.debugHazard);
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDepth(DEPTH.hazards);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(28, 22);
    this.body.setOffset(2, 10);
    scene.groups.debugHazards.add(this);
  }

  /** Apply a reality state to collision + visibility atomically. */
  setReality(on: boolean): void {
    this.body.enable = !on;
    if (on) {
      this.setTint(0x5b6b82);
      this.setAlpha(0.3);
    } else {
      this.clearTint();
      this.setAlpha(1);
    }
  }
}
