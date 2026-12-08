import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export type BossPhase = 1 | 2 | 3;

export interface Root0BossOptions {
  minX: number;
  maxX: number;
  floorY: number;
  solids: Phaser.Physics.Arcade.StaticGroup;
}

/**
 * ROOT-0 — the rogue core guardian (nexus-03).
 *
 * Phase 1 (Corruption): telegraphed falling data blocks.
 * Phase 2 (Debugging): entered on first CODE SHIFT; faster blocks.
 * Phase 3 (Final Commit): entered when both arena Patch Nodes are
 * repaired; shield drops, attacks stop, the Core terminal unlocks.
 */
export class Root0Boss extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  phase: BossPhase = 1;
  defeated = false;
  readonly blocks: Phaser.Physics.Arcade.Group;

  private baseY: number;
  private lastTickAt = 0;
  private nextAttackAt = 0;
  private pendingBlock: { x: number; at: number } | null = null;
  private bar: Phaser.GameObjects.Graphics;
  private telegraph: Phaser.GameObjects.Graphics;

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    private readonly opts: Root0BossOptions,
  ) {
    super(scene, x, y, TEX.root0);
    this.baseY = y;
    this.setDepth(DEPTH.enemies + 5);
    this.setScale(1.15);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(84, 120);
    this.body.setOffset(22, 28);

    this.blocks = scene.physics.add.group();
    scene.physics.add.collider(this.blocks, opts.solids, (_b, object) => {
      const block = object as Phaser.Physics.Arcade.Image;
      block.destroy();
    });

    this.bar = scene.add.graphics().setDepth(DEPTH.enemies + 6);
    this.telegraph = scene.add.graphics().setDepth(DEPTH.effects);
    this.drawBar();
    this.once('destroy', () => {
      this.bar?.destroy();
      this.telegraph?.destroy();
      this.blocks?.destroy(true);
    });
  }

  private drawBar(): void {
    this.bar.clear();
    const w = 104;
    const segW = (w - 8) / 3;
    const y = 0; // graphics origin is positioned above the boss each tick
    const filled = 4 - this.phase;
    for (let i = 0; i < 3; i++) {
      this.bar.fillStyle(i < filled ? 0xe879f9 : 0x2a2440, 0.95);
      this.bar.fillRect(-w / 2 + i * (segW + 4), y, segW, 9);
    }
    this.bar.lineStyle(1, 0xf0abfc, 0.9);
    this.bar.strokeRect(-w / 2, y, w, 9);
  }

  private enterPhase(phase: BossPhase): void {
    if (this.defeated || phase <= this.phase) return;
    this.phase = phase;
    this.pendingBlock = null;
    this.telegraph.clear();
    this.nextAttackAt = this.scene.time.now + 900;
    if (phase === 2) this.setTint(0xff9de2);
    if (phase === 3) this.clearTint();
    this.drawBar();
    bus.emit('boss:phase', { phase });
  }

  /** GameScene hook: first CODE SHIFT opens Phase 2. */
  onCodeShiftUsed(_usageCount: number): void {
    if (this.phase === 1) this.enterPhase(2);
  }

  /** GameScene hook: both arena patches repaired opens Phase 3. */
  onPatchRepaired(count: number): void {
    if (count >= 2) this.enterPhase(3);
  }

  /** Called every frame by GameScene (boss exists only in nexus-03). */
  tick(time: number, playerX: number): void {
    if (this.defeated) return;
    const dt = Phaser.Math.Clamp((time - this.lastTickAt) / 1000, 0, 0.05);
    this.lastTickAt = time;
    // Drift toward a hover point ahead of the player (arena-bounded), so
    // the guardian is present in frame during the encounter.
    const desiredX = Phaser.Math.Clamp(playerX + 240, this.opts.minX, this.opts.maxX);
    const diff = desiredX - this.x;
    this.x += Phaser.Math.Clamp(diff, -110 * dt, 110 * dt);
    this.y = this.baseY + Math.sin(time / 620) * 6;
    this.bar.setPosition(this.x - 52, this.y - 84);
    this.setFlipX(playerX < this.x);

    if (this.pendingBlock) {
      this.telegraph.clear();
      this.telegraph.fillStyle(0xe879f9, 0.75);
      this.telegraph.fillEllipse(this.pendingBlock.x, this.opts.floorY - 4, 46, 12);
      if (time >= this.pendingBlock.at) {
        const bx = this.pendingBlock.x;
        this.pendingBlock = null;
        this.telegraph.clear();
        const block = this.blocks.create(bx, this.opts.floorY - 300, TEX.debugHazard) as Phaser.Physics.Arcade.Image;
        block.setDisplaySize(26, 26);
        block.setTint(0xe879f9);
        block.setDepth(DEPTH.effects);
        const body = block.body as Phaser.Physics.Arcade.Body;
        body.setVelocity(0, 400);
        body.setAllowGravity(false);
        this.nextAttackAt = time + (this.phase === 2 ? 1600 : 2400);
      }
      return;
    }

    if (this.phase < 3 && time >= this.nextAttackAt) {
      const targetX = Phaser.Math.Clamp(playerX, this.opts.minX, this.opts.maxX);
      this.pendingBlock = { x: targetX, at: time + 700 };
    }
  }

  /** Final-commit hit: stop attacks, fade the guardian out. */
  defeat(): void {
    if (this.defeated) return;
    this.defeated = true;
    this.pendingBlock = null;
    this.telegraph.clear();
    this.bar.clear();
    this.blocks.clear(true, true);
    this.scene.tweens.add({
      targets: this,
      alpha: 0.25,
      scale: 0.85,
      duration: 500,
      ease: 'Quad.easeOut',
    });
  }

  get alive(): boolean {
    return !this.defeated;
  }

  /** Arena floor Y is exposed for GameScene damage checks. */
  get floorY(): number {
    return this.opts.floorY;
  }

  get bossDepth(): number {
    return DEPTH.enemies + 5;
  }
}
