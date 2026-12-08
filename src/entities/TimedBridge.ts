import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { reducedMotionEnabled } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { TimedBridgeTimer, type TimedBridgeState } from '@/systems/TimedBridge';
import type { GameScene } from '@/scenes/GameScene';

export interface TimedBridgeOptions {
  linkId: string;
  width: number;
  durationMs?: number;
}

/**
 * A bridge that only exists for a limited time after activation
 * (Sequence Lock completion in nexus-02). Warning blink in the last
 * 2 s; occupancy grace prevents unfair expiry deaths. Reactivatable
 * via its sequence nodes after expiry. Timers are scene-time based, so
 * pausing the scene pauses the countdown; restart recreates the bridge.
 */
export class TimedBridge extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly linkId: string;
  readonly timer: TimedBridgeTimer;
  online = false;

  private warnTween?: Phaser.Tweens.Tween;

  constructor(scene: GameScene, x: number, y: number, options: TimedBridgeOptions) {
    super(scene, x, y, TEX.patchBridge);
    this.linkId = options.linkId;
    this.timer = new TimedBridgeTimer(options.durationMs ?? 8000);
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
    scene.groups.timedBridges.add(this);
    this.once('destroy', () => this.warnTween?.remove());
  }

  /** Bring the bridge online with a reconstruction sweep. */
  activate(): boolean {
    if (this.online) return false;
    this.online = true;
    this.timer.start(this.scene.time.now);
    this.clearTint();
    const widthPx = this.displayWidth;
    const left = this.x - widthPx / 2;
    const scan = this.scene.add
      .rectangle(left + 4, this.y - GAME.TILE_SIZE / 2, 5, GAME.TILE_SIZE * 0.9, 0xe879f9, 0.95)
      .setDepth(DEPTH.tiles + 3);
    this.scene.tweens.add({
      targets: scan,
      x: left + widthPx - 4,
      duration: 300,
      ease: 'Quad.easeOut',
      onComplete: () => scan.destroy(),
    });
    this.scene.time.delayedCall(140, () => {
      if (this.online) this.body.enable = true;
    });
    this.scene.tweens.add({
      targets: this,
      alpha: 1,
      duration: 240,
      delay: 110,
      ease: 'Quad.easeOut',
    });
    return true;
  }

  /** Advance the countdown; GameScene calls this only while online. */
  tick(now: number, occupied: boolean): TimedBridgeState {
    const state = this.timer.poll(now, occupied);
    if (state === 'warning' && !this.warnTween && !reducedMotionEnabled()) {
      this.setTint(0xff8a8a);
      this.warnTween = this.scene.tweens.add({
        targets: this,
        alpha: 0.4,
        duration: 160,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    if (state === 'warning' && reducedMotionEnabled()) {
      this.setTint(0xff8a8a);
      this.setAlpha(0.55);
    }
    if (state === 'expired') this.deactivate();
    return state;
  }

  /** Take the bridge offline (hologram again); safe to reactivate. */
  deactivate(): void {
    this.online = false;
    this.timer.reset();
    this.warnTween?.remove();
    this.warnTween = undefined;
    this.body.enable = false;
    this.clearTint();
    this.setTint(0x8aa4c4);
    this.setAlpha(0.14);
    this.scene.tweens.killTweensOf(this);
  }
}
