import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';

/**
 * NEURAL dialogue panel: portrait, name plate and a typewriter reveal.
 *
 * Presentation only — the line text always comes from the caller (authored
 * fallback or the clamped /api/neural response) and is rendered as plain
 * text. Showing a panel never waits on the network: callers pass a line
 * immediately and may prepend a generated one when it arrives.
 */
export class NeuralDialogue {
  /** Current body text object (kept for compatibility with Npc.bubble). */
  bodyText?: Phaser.GameObjects.Text;

  private container?: Phaser.GameObjects.Container;
  private typer?: Phaser.Time.TimerEvent;
  private hideTimer?: Phaser.Time.TimerEvent;
  private token = 0;

  constructor(private readonly scene: Phaser.Scene) {
    // Self-cleanup: timers/tweens of a dead panel must never fire into a
    // restarted scene (scene shutdown destroys the display objects anyway).
    this.scene.events.once('shutdown', () => this.destroy());
  }

  show(x: number, y: number, name: string, line: string, tone: 'calm' | 'warm' = 'calm'): void {
    this.destroy(true);
    const token = ++this.token;
    const panelW = 252;
    const panelH = 86;

    const bg = this.scene.add
      .rectangle(0, 0, panelW, panelH, 0x07101d, 0.94)
      .setStrokeStyle(1, 0x22d3ee, 0.85);
    const accent = this.scene.add.rectangle(-panelW / 2 + 3, 0, 3, panelH - 10, 0x22d3ee, 0.9);

    const children: Phaser.GameObjects.GameObject[] = [bg, accent];

    if (this.scene.textures.exists(TEX.neuralAvatar)) {
      const portrait = this.scene.add
        .image(-panelW / 2 + 30, 0, TEX.neuralAvatar)
        .setDisplaySize(48, 48);
      // Expression state: warm tint for alerts/completions, calm cyan default.
      portrait.setTint(tone === 'warm' ? 0xffd9a0 : 0xffffff);
      children.push(portrait);
      this.scene.tweens.add({
        targets: portrait,
        alpha: { from: 0.75, to: 1 },
        duration: 700,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    const nameText = this.scene.add
      .text(-panelW / 2 + 62, -panelH / 2 + 10, name, {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: tone === 'warm' ? '#ffd166' : '#22d3ee',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0);
    children.push(nameText);

    const textX = -panelW / 2 + 62;
    const body = this.scene.add
      .text(textX, -panelH / 2 + 30, '', {
        fontFamily: GAME.FONT,
        fontSize: '13px',
        color: '#eaf3ff',
        wordWrap: { width: panelW - 74 },
        lineSpacing: 3,
      })
      .setOrigin(0, 0);
    children.push(body);
    this.bodyText = body;

    const container = this.scene.add
      .container(x, y)
      .setDepth(DEPTH.npcs + 2)
      .setAlpha(0)
      .add(children);
    this.container = container;
    this.scene.tweens.add({
      targets: container,
      alpha: 1,
      y: y - 6,
      duration: 160,
      ease: 'Quad.easeOut',
    });

    // Typewriter reveal of the (already-trusted, clamped) plain-text line.
    let shown = 0;
    body.setText('');
    this.typer = this.scene.time.addEvent({
      delay: 13,
      loop: true,
      callback: () => {
        if (this.token !== token) return;
        shown += 2;
        body.setText(line.slice(0, shown));
        if (shown >= line.length) this.typer?.remove(false);
      },
    });

    this.hideTimer = this.scene.time.delayedCall(3800, () => {
      if (this.token !== token) return;
      this.scene.tweens.add({
        targets: container,
        alpha: 0,
        y: y + 4,
        duration: 220,
        onComplete: () => {
          if (this.token === token) this.destroy(true);
        },
      });
    });
  }

  destroy(keepToken = false): void {
    this.typer?.remove(false);
    this.hideTimer?.remove(false);
    this.container?.destroy(true);
    this.container = undefined;
    this.bodyText = undefined;
    if (!keepToken) this.token += 1;
  }
}
