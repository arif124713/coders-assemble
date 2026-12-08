import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { reducedMotionEnabled, trackAmbientTween } from '@/core/sfx';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';
import type { ObjectiveKeyId } from '@/types';

/** Distinct presentation per security key (Coders Assemble objective items). */
export const KEY_STYLE: Record<ObjectiveKeyId, { tint: number; label: string; burst: number }> = {
  access: { tint: 0x38bdf8, label: 'ACCESS KEY', burst: 0x38bdf8 },
  override: { tint: 0xe879f9, label: 'OVERRIDE KEY', burst: 0xe879f9 },
  root: { tint: 0xfbbf24, label: 'ROOT KEY', burst: 0xfbbf24 },
};

/**
 * A mandatory security key (access / override / root). Modelled on Coin:
 * no gravity, immovable, joins the keys group in its constructor, bobs and
 * pops on collection. Gameplay state lives in GameState.collectKey().
 */
export class ObjectiveKey extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  readonly keyId: ObjectiveKeyId;
  collected = false;

  constructor(scene: GameScene, x: number, y: number, keyId: ObjectiveKeyId) {
    super(scene, x, y, TEX.key);
    this.keyId = keyId;
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.items);
    this.setTint(KEY_STYLE[keyId].tint);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(20, 20);
    this.body.setOffset(2, 2);

    scene.groups.keys.add(this);

    if (!reducedMotionEnabled()) {
      trackAmbientTween(
        scene,
        scene.tweens.add({
          targets: this,
          y: y - 4,
          duration: 800,
          delay: Math.random() * 400,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        }),
      );
      trackAmbientTween(
        scene,
        scene.tweens.add({
          targets: this,
          scaleX: 0.72,
          duration: 650,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        }),
      );
    }
  }

  collect(): boolean {
    if (this.collected) return false;
    this.collected = true;
    this.body.enable = false;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      y: this.y - 22,
      alpha: 0,
      scale: 1.8,
      duration: 260,
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
