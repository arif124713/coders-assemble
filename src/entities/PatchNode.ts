import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { reducedMotionEnabled, trackAmbientTween } from '@/core/sfx';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Patch Node — the original Coders Assemble mechanic.
 *
 * Stand on the repaired console and press E (or the touch `E` button) to run
 * a patch. Linked data bridges become solid and visible. A node is one-shot;
 * if the player walks away before interacting, the bridge simply stays broken
 * and can be patched later. Nothing here can permanently softlock progress.
 */
export class PatchNode extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly linkId: string;
  repaired = false;

  private prompt: Phaser.GameObjects.Text;
  private glow: Phaser.GameObjects.Arc;
  private pulseTween?: Phaser.Tweens.Tween;

  constructor(scene: GameScene, x: number, y: number, linkId: string) {
    super(scene, x, y, TEX.patchNodeOff);
    this.linkId = linkId;
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDepth(DEPTH.items);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(28, 46);
    this.body.setOffset(2, 2);
    scene.groups.patchNodes.add(this);

    this.glow = scene.add
      .circle(this.x, this.y - 22, 24, 0x22d3ee, 0.06)
      .setDepth(DEPTH.items - 1)
      .setAlpha(0);
    if (!reducedMotionEnabled()) this.startPulse();

    this.prompt = scene.add
      .text(this.x, this.y - 58, 'E  PATCH', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#05080d',
        backgroundColor: '#22d3ee',
        padding: { x: 5, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.items + 2)
      .setAlpha(0);

    this.once('destroy', () => {
      this.prompt.destroy();
      this.glow.destroy();
    });
  }

  private startPulse(): void {
    this.pulseTween?.stop();
    this.pulseTween = trackAmbientTween(
      this.scene,
      this.scene.tweens.add({
        targets: this.glow,
        scale: 1.18,
        alpha: { from: 0.1, to: 0.03 },
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      }),
    );
  }

  /** Reduced-motion toggle applied mid-level (called from Pause resume). */
  setCalm(calm: boolean): void {
    if (calm) {
      this.pulseTween?.stop();
      this.pulseTween = undefined;
    } else if (!this.pulseTween) {
      this.startPulse();
    }
  }

  /** When true (timed bridge expired), a repaired sequence node shows its prompt again. */
  promptOverride = false;

  /** Show the prompt only when the player is close enough to interact. */
  setNearby(near: boolean): void {
    const visible = near && (!this.repaired || this.promptOverride);
    this.prompt.setAlpha(visible ? 1 : 0);
    this.glow.setAlpha(visible ? 1 : 0);
  }

  /** Visual state for Sequence Lock nodes (correct = cyan, wrong = red). */
  setSequenceState(state: 'correct' | 'wrong'): void {
    this.setTint(state === 'wrong' ? 0xff8a8a : 0xffffff);
    if (state === 'correct') this.clearTint();
  }

  /** Undo a repair (Sequence Lock wrong-order reset). */
  resetPatch(): void {
    this.repaired = false;
    this.setTexture(TEX.patchNodeOff);
    this.clearTint();
    this.prompt.setAlpha(0);
  }

  /** Apply the patch. Returns false when already repaired. */
  repair(): boolean {
    if (this.repaired) return false;
    this.repaired = true;
    this.setTexture(TEX.patchNodeOn);
    this.prompt.setAlpha(0);
    this.glow.setFillStyle(0x7ef2d0, 0.08);
    this.scene.tweens.add({
      targets: this,
      scaleX: 1.12,
      scaleY: 0.9,
      duration: 90,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    return true;
  }
}
