import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { Button } from '@/ui/Button';
import { addCornerBrackets } from '@/ui/panel';
import { calmAmbientTweens, reducedMotionEnabled, setReducedMotion } from '@/core/sfx';
import type { PatchNode } from '@/entities/PatchNode';
import type { GameScene } from '@/scenes/GameScene';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';

/** Pause overlay. Runs above the frozen game scene. */
export class PauseScene extends Phaser.Scene {
  private levelId = '1-1';

  constructor() {
    super(SCENES.PAUSE);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? '1-1';
    input.clearTransient();

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05080d, 0.72)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay - 1);

    // Corner-bracket panel framing the menu buttons.
    this.add
      .rectangle(GAME.WIDTH / 2, 320, 372, 280, 0x0b1220, 0.55)
      .setDepth(DEPTH.overlay - 1);
    addCornerBrackets(this, GAME.WIDTH / 2 - 186, 180, 372, 280, 0x22d3ee, DEPTH.overlay - 1);

    this.add
      .text(GAME.WIDTH / 2, 132, 'PAUSED', {
        fontFamily: GAME.FONT,
        fontSize: '52px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0b1220',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    // Buttons must render above the translucent panel (depth fix).
    new Button(this, GAME.WIDTH / 2, 232, 'Resume', {
      primary: true,
      onClick: () => this.resume(),
    }).setDepth(DEPTH.overlay + 1);
    new Button(this, GAME.WIDTH / 2, 292, 'Restart level', { onClick: () => this.restart() }).setDepth(
      DEPTH.overlay + 1,
    );
    new Button(this, GAME.WIDTH / 2, 352, 'Quit to level select', { onClick: () => this.quit() }).setDepth(
      DEPTH.overlay + 1,
    );

    const motionStatus = this.add
      .text(GAME.WIDTH / 2, 442, '', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#9fe8ff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);
    const showMotion = () =>
      motionStatus.setText(reducedMotionEnabled() ? 'Reduced motion: ON' : 'Reduced motion: OFF');
    showMotion();
    new Button(this, GAME.WIDTH / 2, 412, 'Reduced motion', {
      onClick: () => {
        setReducedMotion(!reducedMotionEnabled());
        showMotion();
      },
    }).setDepth(DEPTH.overlay + 1);

    this.add
      .text(GAME.WIDTH / 2, 490, 'ESC / P  resume      R  restart      Q  quit      M  mute', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#c9d6e8',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-P', () => this.resume());
    this.input.keyboard?.on('keydown-R', () => this.restart());
    this.input.keyboard?.on('keydown-Q', () => this.quit());
  }

  private resume(): void {
    // Apply the Reduced Motion toggle to the live level on resume: calm
    // every tracked ambient tween and Patch Node pulse when ON (and
    // restore node pulses when turned back OFF). Trigger-time effects
    // (shakes/flashes) re-check the preference on every use.
    try {
      const game = this.scene.get(SCENES.GAME) as GameScene;
      const calm = reducedMotionEnabled();
      if (calm) calmAmbientTweens(game);
      game.groups?.patchNodes
        ?.getChildren()
        .forEach((n) => (n as PatchNode).setCalm(calm));
    } catch {
      // Game scene may already be gone — resume attempt below still applies.
    }
    this.scene.resume(SCENES.GAME);
    this.scene.stop();
  }

  private restart(): void {
    gameState.prepareRestart();
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.GAME, { levelId: this.levelId });
  }

  private quit(): void {
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.LEVEL_SELECT);
  }
}
