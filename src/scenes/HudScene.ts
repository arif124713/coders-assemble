import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { reducedMotionEnabled } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { TouchControls } from '@/ui/TouchControls';
import { addCornerBrackets } from '@/ui/panel';

/**
 * Heads-up display, running as a parallel scene above the game.
 *
 * It listens to the event bus rather than reaching into GameScene. That keeps
 * the HUD replaceable: delete this file and the game still runs.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private keysText!: Phaser.GameObjects.Text;
  private modeText!: Phaser.GameObjects.Text;
  private neuralText!: Phaser.GameObjects.Text;
  private keysRequired = 0;
  private section = '';
  private toast!: Phaser.GameObjects.Text;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(this.levelId);
    this.keysRequired = level?.keysRequired ?? 0;
    this.section = level?.sections?.[0]?.label ?? '';

    this.add
      .rectangle(0, 0, GAME.WIDTH, 54, 0x0b1220, 0.5)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    // Sci-fi corner brackets frame the HUD bar without covering gameplay.
    addCornerBrackets(this, 6, 5, GAME.WIDTH - 12, 44, 0x22d3ee, DEPTH.hud - 1)
      .setScrollFactor(0)
      .setAlpha(0.55);

    this.add.image(30, 27, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(48, 27, '', { fontFamily: GAME.FONT, fontSize: '18px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(136, 27, '', { fontFamily: GAME.MONO, fontSize: '14px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH / 2, 16, level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '17px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.livesText = this.add
      .text(GAME.WIDTH - 62, 27, '', { fontFamily: GAME.FONT, fontSize: '20px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH - 24, 27, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    // >=44px touch target over the pause glyph (audit UX-04).
    this.add
      .rectangle(GAME.WIDTH - 24, 27, 48, 48, 0xffffff, 0)
      .setDepth(DEPTH.hud + 1)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    this.keysText = this.add
      .text(GAME.WIDTH / 2, 44, '', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#7ef2d0',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);

    this.modeText = this.add
      .text(GAME.WIDTH / 2, 63, 'NORMAL', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#8aa4c4',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);

    this.neuralText = this.add
      .text(12, GAME.HEIGHT - 12, 'NEURAL ···', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#5b6b82',
      })
      .setOrigin(0, 1)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    this.toast = this.add
      .text(GAME.WIDTH / 2, 86, '', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#ffffff',
        backgroundColor: '#0b1220cc',
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: 620 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.refreshStats();

    this.unsubscribers.push(
      bus.on('objective:key-collected', () => {
        this.refreshStats();
        // Key-counter pulse + completion emphasis (visual only).
        if (!reducedMotionEnabled()) {
          this.tweens.add({
            targets: this.keysText,
            scale: 1.3,
            duration: 110,
            yoyo: true,
            ease: 'Quad.easeOut',
          });
        }
      }),
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('section:changed', ({ section }) => {
        this.section = section;
        this.refreshStats();
      }),
      bus.on('toast', ({ text }) => this.showToast(text)),
      bus.on('codeshift:changed', ({ debug }) => {
        this.modeText.setText(debug ? '◆ DEBUG MODE' : 'NORMAL');
        this.modeText.setColor(debug ? '#e879f9' : '#8aa4c4');
      }),
      bus.on('neural:status', ({ online }) => {
        this.neuralText.setText(online ? 'NEURAL ● LIVE' : 'NEURAL ● OFFLINE');
        this.neuralText.setColor(online ? '#7ef2d0' : '#8aa4c4');
      }),
    );

    if (level?.hint) {
      this.time.delayedCall(400, () => this.showToast(level.hint ?? ''));
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      this.touch = new TouchControls(this);
    }

    this.events.once('shutdown', () => {
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`SCORE ${gameState.score}`);
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, 3 - gameState.lives));
    this.livesText.setText(filled + empty);
    const keyCounter =
      this.keysRequired > 0 ? `◆ KEYS ${gameState.keys.length}/${this.keysRequired}` : '';
    this.keysText.setText([this.section, keyCounter].filter(Boolean).join('  ·  '));
  }

  private showToast(text: string): void {
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.time.delayedCall(4200, () => {
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 400 });
        });
      },
    });
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
