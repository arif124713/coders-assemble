import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { playSfx, reducedMotionEnabled } from '@/core/sfx';
import { TEX } from '@/core/textures';

interface IntroLine {
  text: string;
  color: string;
}

const LINES: IntroLine[] = [
  { text: 'MIRA // TEAM CHAT: "You said this was just a small bug fix."', color: '#ffd166' },
  {
    text: 'MIRA: "The network is showing places that do not exist. Tell me you know what you are doing."',
    color: '#ffd166',
  },
  {
    text: 'PLAYER: "Three nights on a group project. I did not think I would debug reality today."',
    color: '#7ef2d0',
  },
  { text: '', color: '#eaf3ff' },
  { text: 'NEXUS SYSTEM: ONLINE', color: '#eaf3ff' },
  { text: 'WARNING: REALITY INTEGRITY: 72%', color: '#ffd166' },
  { text: 'CRITICAL ERROR: ROOT ACCESS OVERRIDDEN', color: '#ff8a8a' },
  { text: 'UNKNOWN USER: ROOT-0', color: '#ff8a8a' },
  { text: 'ROOT-0: "Every reality has flaws. I will remove them all."', color: '#a3e635' },
  {
    text: 'ROOT-0: "I have seen what chance can take. I will not leave reality to chance again."',
    color: '#a3e635',
  },
  { text: 'ORIN: "You are trying to rewrite reality like it is software?"', color: '#7ef2d0' },
  { text: 'ROOT-0: "Reality IS code, coder. And I have the root password."', color: '#a3e635' },
  { text: 'GUARDIAN PROTOCOL: FAILED', color: '#ff8a8a' },
  { text: 'MULTIVERSE COLLAPSE: INITIATED', color: '#ff8a8a' },
  { text: 'ORIN: "You do not need a superpower to save the world."', color: '#7ef2d0' },
  { text: 'ORIN: "All you need is the ability to find what is broken."', color: '#7ef2d0' },
  { text: '>> THE CODER INITIATIVE: ACTIVE', color: '#22d3ee' },
];

/**
 * Skippable opening terminal sequence (Project Nexus failure). Plays once
 * per page session before the Coders Assemble level; every later entry
 * (retry, restart, other levels) goes straight to gameplay.
 */
export class IntroScene extends Phaser.Scene {
  static seen = false;

  private levelId = 'nexus-01';
  private done = false;
  private runId = 0;

  constructor() {
    super(SCENES.INTRO);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? 'nexus-01';
    this.done = false;
    const run = ++this.runId;

    createBackground(this, resolveTheme('nexus'), GAME.WIDTH);
    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05080d, 0.88)
      .setOrigin(0)
      .setDepth(DEPTH.background);

    // Digital-multiverse constellation behind the terminal panel.
    const constellation = this.add.graphics().setDepth(DEPTH.background + 1);
    const nodes: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 16; i++) {
      nodes.push({
        x: 90 + ((i * 173 + 41) % (GAME.WIDTH - 180)),
        y: 110 + ((i * 97 + 23) % (GAME.HEIGHT - 210)),
      });
    }
    constellation.lineStyle(1, 0x22d3ee, 0.28);
    for (let i = 0; i < nodes.length - 1; i++) {
      constellation.lineBetween(nodes[i].x, nodes[i].y, nodes[i + 1].x, nodes[i + 1].y);
    }
    for (const n of nodes) {
      constellation.fillStyle(0x67e8f9, 0.8);
      constellation.fillCircle(n.x, n.y, 2.5);
    }
    if (!reducedMotionEnabled()) {
      this.tweens.add({
        targets: constellation,
        alpha: 0.55,
        duration: 2600,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Antagonist hologram (fades in for the ROOT-0 lines) + NEURAL avatar mark.
    const antagonist = this.add
      .image(GAME.WIDTH - 176, 232, TEX.antagonist)
      .setDisplaySize(132, 198)
      .setAlpha(0)
      .setDepth(DEPTH.background + 3);
    if (this.textures.exists(TEX.neuralAvatar)) {
      this.add
        .image(GAME.WIDTH - 96, 118, TEX.neuralAvatar)
        .setDisplaySize(42, 42)
        .setAlpha(0.9)
        .setDepth(DEPTH.background + 3);
    }

    this.add
      .text(GAME.WIDTH / 2, 56, 'PROJECT NEXUS // ACCESS LABORATORY', {
        fontFamily: GAME.MONO,
        fontSize: '15px',
        color: '#22d3ee',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    // Terminal window panel keeps 17 lines readable without hitting the footer.
    this.add
      .rectangle(64, 82, GAME.WIDTH - 128, 424, 0x07101d, 0.58)
      .setOrigin(0)
      .setStrokeStyle(1, 0x1f3a5c, 0.9)
      .setDepth(DEPTH.background + 1);
    this.add
      .rectangle(76, 94, 2, 392, 0x22d3ee, 0.55)
      .setOrigin(0)
      .setDepth(DEPTH.background + 2);

    const texts = LINES.map((line, i) =>
      this.add
        .text(94, 100 + i * 24, line.text, {
          fontFamily: GAME.MONO,
          fontSize: '15px',
          color: line.color,
        })
        .setDepth(DEPTH.overlay)
        .setAlpha(0),
    );

    this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 26, 'ENTER / CLICK — skip · recover the 3 security keys', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#9fb4cc',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    // Closing title card, revealed just before the auto-finish.
    const titleCard = this.add
      .text(GAME.WIDTH / 2, 252, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '64px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0b2436',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay + 1)
      .setAlpha(0);
    this.time.delayedCall(350 + LINES.length * 620 - 500, () => {
      if (this.runId !== run || this.done) return;
      this.tweens.add({ targets: titleCard, alpha: 1, duration: 600, ease: 'Quad.easeOut' });
    });

    texts.forEach((text, i) => {
      this.time.delayedCall(350 + i * 620, () => {
        if (this.runId !== run || this.done) return;
        text.setAlpha(1);
        if (i === 6 && !reducedMotionEnabled()) this.cameras.main.flash(140, 255, 90, 90); // integrity failure
        if (i === 8) {
          // Antagonist hologram arrives with a glitch sting.
          playSfx(this, 'villain', { volume: 0.5 });
          this.tweens.add({ targets: antagonist, alpha: 0.85, duration: 500 });
          if (!reducedMotionEnabled()) {
            this.tweens.add({
              targets: antagonist,
              x: antagonist.x + 3,
              duration: 70,
              yoyo: true,
              repeat: 9,
              ease: 'Stepped',
            });
          }
        }
        if (i === 12) this.tweens.add({ targets: antagonist, alpha: 0, duration: 500 });
      });
    });
    this.time.delayedCall(350 + LINES.length * 620 + 1400, () => {
      if (this.runId === run) this.finish();
    });

    this.input.keyboard?.once('keydown-ENTER', () => this.finish());
    this.input.keyboard?.once('keydown-SPACE', () => this.finish());
    this.input.once('pointerdown', () => this.finish());
  }

  private finish(): void {
    if (this.done) return;
    this.done = true;
    IntroScene.seen = true;
    this.scene.start(SCENES.GAME, { levelId: this.levelId });
  }
}
