import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { createBackground } from '@/core/background';
import { playSfx, reducedMotionEnabled } from '@/core/sfx';
import { resolveTheme } from '@/config/theme';
import { TEX } from '@/core/textures';
import type { RunResult } from '@/types';

interface EndingLine {
  text: string;
  color: string;
  size: number;
  delay?: number;
}

interface EndingStage {
  lines: EndingLine[];
  duration: number;
}

const STAGES: EndingStage[] = [
  {
    duration: 4200,
    lines: [
      { text: 'MASTER COMMIT: READY', color: '#ff8a8a', size: 30 },
      { text: 'ALL UNIVERSES WILL BE OVERWRITTEN', color: '#ff8a8a', size: 18, delay: 500 },
      { text: 'CONFIRMATION REQUIRED...', color: '#ffd166', size: 18, delay: 1100 },
      { text: 'ROOT-0: "You think you can defeat me with a few lines of code?"', color: '#a3e635', size: 19, delay: 1900 },
      { text: 'ROOT-0: "I am the architect of a perfect reality. You are a bug in it."', color: '#a3e635', size: 19, delay: 2600 },
    ],
  },
  {
    duration: 4600,
    lines: [
      { text: 'PLAYER: "Maybe not. But I know how to find a bug."', color: '#7ef2d0', size: 20 },
      { text: 'ORIN: "Kid, whatever you do — do not let him commit."', color: '#eaf3ff', size: 19, delay: 900 },
      { text: '> git revert --multiverse', color: '#22d3ee', size: 34, delay: 2100 },
    ],
  },
  {
    duration: 3400,
    lines: [
      { text: 'ROOT-0 CORE: OFFLINE', color: '#22d3ee', size: 30 },
      { text: 'REALITY INTEGRITY: RESTORED', color: '#7ef2d0', size: 20, delay: 700 },
      { text: 'NEXUS SYSTEM: STABLE', color: '#7ef2d0', size: 20, delay: 1300 },
    ],
  },
  {
    duration: 4600,
    lines: [
      { text: 'ORIN: "Coders..."', color: '#eaf3ff', size: 24 },
      { text: 'TEAM: "ASSEMBLE!"', color: '#ffd166', size: 52, delay: 900 },
      { text: 'MIRA: "You did not fix this alone. We are still here."', color: '#ffd166', size: 18, delay: 1600 },
      { text: 'DECODIFY — CODERS ASSEMBLE', color: '#ffffff', size: 22, delay: 2400 },
      { text: 'ONE TEAM. ONE MISSION. ONE FINAL COMMIT.', color: '#9fb4cc', size: 15, delay: 3000 },
    ],
  },
  {
    duration: 6400,
    lines: [
      { text: 'NEURAL: "Master Commit interrupted at 97%. Reality restoration successful."', color: '#7ef2d0', size: 18 },
      { text: 'NEURAL: "Wait... I am detecting another signal."', color: '#ffd166', size: 19, delay: 1500 },
      { text: 'ORIN: "From where?"', color: '#eaf3ff', size: 18, delay: 2600 },
      { text: 'NEURAL: "I do not know. It is not coming from our universe."', color: '#ffd166', size: 19, delay: 3600 },
      { text: 'UNKNOWN UNIVERSE DETECTED — SIGNAL: ACTIVE', color: '#ff8a8a', size: 17, delay: 4700 },
      { text: 'SOURCE: UNKNOWN', color: '#ff8a8a', size: 17, delay: 5400 },
    ],
  },
  {
    duration: 4200,
    lines: [
      { text: 'DECODIFY WILL RETURN', color: '#ffffff', size: 44 },
      { text: 'ENTER / CLICK — continue', color: '#9fb4cc', size: 14, delay: 800 },
    ],
  },
];

/**
 * Scripted final sequence for Coders Assemble levels: ROOT-0 hologram ->
 * `git revert --multiverse` -> CODERS ASSEMBLE card -> 97% cliffhanger.
 * Auto-advances, skippable stage-by-stage (Enter/Space/click), then hands
 * the RunResult to the Result screen exactly once.
 */
export class EndingScene extends Phaser.Scene {
  private result!: RunResult;
  private stageIndex = 0;
  private finished = false;
  private stageTexts: Phaser.GameObjects.Text[] = [];
  private timer?: Phaser.Time.TimerEvent;
  private antagonist?: Phaser.GameObjects.Image;

  constructor() {
    super(SCENES.ENDING);
  }

  create(result: RunResult): void {
    this.result = result;
    this.stageIndex = 0;
    this.finished = false;

    createBackground(this, resolveTheme('nexus'), GAME.WIDTH);
    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05080d, 0.9)
      .setOrigin(0)
      .setDepth(DEPTH.background);

    // Antagonist hologram, staged in during the silicon confrontation.
    this.antagonist = this.add
      .image(GAME.WIDTH - 132, 196, TEX.antagonist)
      .setDisplaySize(156, 234)
      .setAlpha(0)
      .setDepth(DEPTH.background + 2);

    this.showStage(0);

    this.input.keyboard?.on('keydown-ENTER', () => this.next());
    this.input.keyboard?.on('keydown-SPACE', () => this.next());
    this.input.on('pointerdown', () => this.next());
  }

  private showStage(index: number): void {
    this.timer?.remove(false);
    this.stageTexts.forEach((t) => t.destroy());
    this.stageTexts = [];

    const stage = STAGES[index];
    if (!stage) {
      this.finish();
      return;
    }
    if (index === 2) playSfx(this, 'victory', { volume: 0.6 });

    // Staging: hologram presence, camera move, restoration impact.
    const holo = this.antagonist;
    if (holo) {
      this.tweens.killTweensOf(holo);
      if (index === 0) {
        playSfx(this, 'villain', { volume: 0.5 });
        holo.setAlpha(0).setX(GAME.WIDTH - 132);
        this.tweens.add({ targets: holo, alpha: 0.9, duration: 600 });
        if (!reducedMotionEnabled()) {
          this.tweens.add({
            targets: holo,
            x: holo.x + 4,
            duration: 80,
            yoyo: true,
            repeat: 12,
            ease: 'Stepped',
          });
          this.cameras.main.zoomTo(1.12, 1000);
        }
      } else if (index === 1) {
        this.tweens.add({ targets: holo, alpha: 0.35, duration: 500 });
      } else if (index === 2) {
        this.tweens.add({ targets: holo, alpha: 0, duration: 350 });
        if (!reducedMotionEnabled()) {
          this.cameras.main.zoomTo(1, 800);
          this.cameras.main.flash(180, 126, 242, 208);
          this.cameras.main.shake(140, 0.004);
        }
      } else {
        holo.setAlpha(0);
      }
    }

    const totalHeight = stage.lines.length * 44;
    const startY = GAME.HEIGHT / 2 - totalHeight / 2;
    stage.lines.forEach((line, i) => {
      const text = this.add
        .text(GAME.WIDTH / 2, startY + i * 44, line.text, {
          fontFamily: line.size >= 26 ? GAME.FONT : GAME.MONO,
          fontSize: `${line.size}px`,
          color: line.color,
          align: 'center',
          fontStyle: line.size >= 26 ? 'bold' : 'normal',
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay)
        .setAlpha(0);
      this.tweens.add({ targets: text, alpha: 1, duration: 240, delay: line.delay ?? 0 });
      this.stageTexts.push(text);
    });

    this.timer = this.time.delayedCall(stage.duration, () => this.next());
  }

  private next(): void {
    if (this.finished) return;
    this.showStage(this.stageIndex + 1);
    this.stageIndex += 1;
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    this.timer?.remove(false);
    this.scene.start(SCENES.RESULT, this.result);
  }
}
