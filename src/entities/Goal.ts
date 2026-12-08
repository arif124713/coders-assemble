import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { reducedMotionEnabled, trackAmbientTween } from '@/core/sfx';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export interface GoalOptions {
  /** `flag` is the starter exit; `terminal` is a Nexus objective terminal. */
  style?: 'flag' | 'terminal';
  /** World label above a terminal (default `ROOT-0 CORE`). */
  label?: string;
}

/**
 * The exit. Its origin is at the bottom so it always stands on the floor of
 * the tile it was placed in.
 *
 * The ROOT-0 Engine variant also shows a red/green screen and a world label so
 * the final objective reads as a terminal, not a generic flagpole.
 */
export class Goal extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private readonly terminal: boolean;
  private label?: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number, options: GoalOptions = {}) {
    const terminal = options.style === 'terminal';
    super(scene, x, y, terminal ? TEX.terminalLocked : TEX.goal);
    this.terminal = terminal;
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDepth(DEPTH.items);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    if (terminal) {
      this.label = scene.add
        .text(this.x, this.y - 88, options.label ?? 'ROOT-0 CORE', {
          fontFamily: GAME.MONO,
          fontSize: '11px',
          color: '#ff8a8a',
          backgroundColor: '#0b1220cc',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.items + 1);
      this.once('destroy', () => this.label?.destroy());
    }

    if (!reducedMotionEnabled()) {
      trackAmbientTween(
        scene,
        scene.tweens.add({
          targets: this,
          scaleX: 1.04,
          duration: 1200,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        }),
      );
    }
  }

  /** Swap the ROOT-0 Engine screen between locked (red) and restored (cyan). */
  setUnlocked(unlocked: boolean): void {
    if (!this.terminal) return;
    this.setTexture(unlocked ? TEX.terminalUnlocked : TEX.terminalLocked);
    this.label?.setColor(unlocked ? '#7ef2d0' : '#ff8a8a');
  }
}
