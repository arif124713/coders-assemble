import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { playSfx, reducedMotionEnabled, setMusicRate, startMusic, toggleMute } from '@/core/sfx';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { adaptiveHintFor, getNeuralLine, type NeuralContext } from '@/ai/neural';
import { createPlayer } from '@/content/player';
import { CodeShiftController } from '@/systems/CodeShift';
import { SequenceLock } from '@/systems/SequenceLock';
import type { Checkpoint } from '@/entities/Checkpoint';
import type { DebugHazard } from '@/entities/DebugHazard';
import type { DebugPlatform } from '@/entities/DebugPlatform';
import type { Coin } from '@/entities/Coin';
import type { Enemy } from '@/entities/Enemy';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import { KEY_STYLE, type ObjectiveKey } from '@/entities/ObjectiveKey';
import type { PatchBridge } from '@/entities/PatchBridge';
import type { PatchNode } from '@/entities/PatchNode';
import type { TimedBridge } from '@/entities/TimedBridge';
import type { Player } from '@/entities/Player';
import { Root0Boss } from '@/entities/Root0Boss';
import type { Spring } from '@/entities/Spring';
import { getLevel, nextLevel } from '@/levels/worlds';
import { rankFor, type Rank } from '@/systems/ranking';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { save } from '@/systems/SaveManager';
import { TuningPanel } from '@/ui/TuningPanel';
import type { LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  keys: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
  patchNodes: Phaser.Physics.Arcade.StaticGroup;
  bridges: Phaser.Physics.Arcade.StaticGroup;
  checkpoints: Phaser.Physics.Arcade.StaticGroup;
  debugPlatforms: Phaser.Physics.Arcade.StaticGroup;
  debugHazards: Phaser.Physics.Arcade.StaticGroup;
  timedBridges: Phaser.Physics.Arcade.StaticGroup;
}

interface GameSceneData {
  levelId?: string;
}

/**
 * The level scene: builds the world, owns the player, and resolves every
 * interaction (collect, stomp, hurt, bounce, finish).
 *
 * Deliberately flat — you can read it top to bottom. Systems live in
 * `src/systems` so this file stays about *rules*, not plumbing.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;

  private finished = false;
  private dying = false;
  private lastLockedAt = 0;
  private lastSection = '';
  private nearPatchNode?: PatchNode;
  private tuning?: TuningPanel;
  /** Active Safe Commit respawn point, when this level has a checkpoint. */
  private respawnPoint?: { x: number; y: number };
  /** Pooled burst emitter (premium pass: one emitter, reused by burst()). */
  private burstEmitter?: Phaser.GameObjects.Particles.ParticleEmitter;
  /** Corrupted Reality Surge mid-game beat (nexus-01, at 3/3 keys). */
  surgePlayed = false;
  /** Attempt token: stale async NEURAL replies from a prior attempt are dropped. */
  private runToken = 0;
  /** CODE SHIFT authority (single sync point for all debug geometry). */
  readonly codeShift = new CodeShiftController();
  /** ROOT-0 boss in nexus-03 (null elsewhere). */
  boss?: Root0Boss;
  /** Debug Protocol run stats (Results screen + NEURAL context). */
  /** Sequence Lock for this level, when its JSON declares one. */
  sequenceLock: SequenceLock | null = null;
  deathsThisLevel = 0;
  patchesRepaired = 0;
  secretsFound = 0;
  levelTimeMs = 0;
  finalRank?: Rank;
  /** Adaptive-hint failure tracking (per level; reset on level change). */
  failedObstacles: Record<string, number> = {};
  repairedNodeLinks: string[] = [];
  private pendingHint: string | null = null;
  private prevLevelIdForStats = '';
  /** Centralized hit-stop timer (single owner; restored on shutdown). */
  private hitStopTimer?: Phaser.Time.TimerEvent;
  private prevGrounded = true;
  private prevVy = 0;
  /** Last-seen platform positions, so we can compute their per-frame motion. */
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    this.finished = false;
    this.dying = false;
    this.lastSection = '';
    this.nearPatchNode = undefined;
    this.respawnPoint = undefined;
    this.surgePlayed = false;
    this.runToken += 1;
    this.codeShift.reset();
    this.sequenceLock = def.sequence?.length ? new SequenceLock(def.sequence) : null;
    this.deathsThisLevel = 0;
    this.patchesRepaired = 0;
    this.secretsFound = 0;
    this.levelTimeMs = 0;
    this.finalRank = undefined;
    if (this.prevLevelIdForStats && this.prevLevelIdForStats !== def.id) {
      this.failedObstacles = {};
      this.repairedNodeLinks = [];
    }
    this.prevLevelIdForStats = def.id;
    this.prevGrounded = true;
    this.prevVy = 0;
    this.platformPrev.clear();
    gameState.startLevel(def.id);
    input.clearTransient();

    this.physics.world.gravity.y = TUNING.gravity;

    const theme = resolveTheme(def.theme);
    createBackground(this, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      keys: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
      patchNodes: this.physics.add.staticGroup(),
      bridges: this.physics.add.staticGroup(),
      checkpoints: this.physics.add.staticGroup(),
      debugPlatforms: this.physics.add.staticGroup(),
      debugHazards: this.physics.add.staticGroup(),
      timedBridges: this.physics.add.staticGroup(),
    };

    this.level = new LevelManager(
      this,
      def,
      theme.tileTint ?? 0xffffff,
      theme.tileStyle ?? 'grass',
    );
    this.level.build();
    this.level.goal?.setUnlocked(
      (def.keysRequired ?? 0) === 0 || gameState.keys.length >= (def.keysRequired ?? 0),
    );

    const spawn = this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    this.player = createPlayer(this, spawn.x, spawn.y);

    if (def.boss && this.level.goal) {
      const goal = this.level.goal;
      this.boss = new Root0Boss(this, goal.x - 300, goal.y - 220, {
        minX: goal.x - 620,
        maxX: goal.x - 40,
        floorY: this.level.heightPx - GAME.TILE_SIZE * 2,
        solids: this.level.solids,
      });
      bus.emit('toast', { text: 'ROOT-0 — DODGE THE FALLING BLOCKS' });
    } else {
      this.boss = undefined;
    }

    this.setupCamera();
    this.setupCollisions();
    this.syncReality();
    this.enhanceNeuralDialogue();
    this.showPendingHint();

    // One pooled emitter for every burst this attempt (no per-event alloc).
    this.burstEmitter = this.add.particles(0, 0, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      emitting: false,
    });
    this.burstEmitter.setDepth(DEPTH.effects);

    // HUD is a parallel scene so it never scrolls or fades with the camera.
    this.scene.launch(SCENES.HUD, { levelId: def.id });
    this.scene.bringToTop(SCENES.HUD);

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
    });

    this.bindKeys();

    this.events.once('shutdown', () => {
      // World may already be torn down by the time shutdown fires.
      try {
        this.physics?.world?.resume();
      } catch {
        // Scene is going away anyway.
      }
      // Pooled emitter is owned by this attempt — destroy it explicitly so
      // no stale reference or particle work survives the restart.
      try {
        this.burstEmitter?.destroy();
      } catch {
        // Already gone with the display list.
      }
      this.burstEmitter = undefined;
      // Hit-stop must never leak a scaled world into the next attempt.
      try {
        this.physics?.world && (this.physics.world.timeScale = 1);
      } catch {
        // World already gone.
      }
      this.hitStopTimer?.remove(false);
      this.hitStopTimer = undefined;
      this.scene.stop(SCENES.HUD);
      this.tuning?.destroy();
      this.tuning = undefined;
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;
    // Freeze the whole playfield while the tuning panel is open.
    if (this.tuning?.isOpen) return;

    // Live-tunable gravity.
    this.physics.world.gravity.y = TUNING.gravity;

    if (this.finished || this.dying) return;

    this.player.update(time, delta);
    this.boss?.tick(time, this.player.x);
    this.trackGroundDust();
    this.carryRiders();
    this.updateSection();
    this.updatePatchPrompt();
    if (input.consumeInteract()) this.tryPatch();
    if (input.consumeCodeShift()) this.toggleCodeShift();
    this.tickTimedBridges();
    this.levelTimeMs += delta;

    if (this.player.y > this.level.heightPx + 120) this.killPlayer();
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setDeadzone(150, 90);
    cam.fadeIn(220, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    this.physics.add.collider(this.player, this.level.oneways);
    this.physics.add.collider(this.player, this.groups.platforms);
    this.physics.add.collider(this.player, this.groups.bridges);
    this.physics.add.collider(this.player, this.groups.debugPlatforms);
    this.physics.add.collider(this.player, this.groups.timedBridges);

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.bridges);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.keys, (_p, object) => {
      this.handleKey(object as ObjectiveKey);
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      this.killPlayer();
    });

    // CODE SHIFT hazards: lethal in Normal Mode only (body off in Debug).
    this.physics.add.overlap(this.player, this.groups.debugHazards, (_p, object) => {
      if ((object as DebugHazard).body.enable) this.killPlayer();
    });

    // Secret accounting: first Debug-Mode touch of a hidden platform.
    this.physics.add.overlap(this.player, this.groups.debugPlatforms, (_p, object) => {
      const platform = object as DebugPlatform;
      if (this.codeShift.debug && !platform.secretTouched) {
        platform.secretTouched = true;
        this.secretsFound += 1;
        bus.emit('toast', { text: 'SECRET ROUTE FOUND' });
      }
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });

    this.physics.add.overlap(this.player, this.groups.npcs, (_p, object) => {
      (object as Npc).talk(this.time.now);
    });

    this.physics.add.overlap(this.player, this.groups.checkpoints, (_p, object) => {
      this.handleCheckpoint(object as Checkpoint);
    });

    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => {
        this.handleGoal();
      });
    }

    if (this.boss) {
      const boss = this.boss;
      const hurtFromBoss = (fromX: number): void => {
        if (boss.defeated) return;
        if (!this.player.hurt(fromX, this.time.now)) return;
        playSfx(this, 'hurt', { volume: 0.5 });
        this.burst(this.player.x, this.player.y, 0xff8a8a, 6);
        if (!gameState.loseLife()) this.gameOver();
      };
      this.physics.add.overlap(this.player, boss, () => hurtFromBoss(boss.x));
      this.physics.add.overlap(this.player, boss.blocks, (_p, object) => {
        (object as Phaser.Physics.Arcade.Image).destroy();
        hurtFromBoss(boss.x);
      });
    }
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.input.keyboard?.on('keydown-R', () => {
      if (this.finished || this.tuning?.isOpen) return;
      gameState.prepareRestart();
      this.scene.restart({ levelId: this.levelDef.id });
    });
    this.input.keyboard?.once('keydown', () => {
      // Distinct loop per campaign level; starter levels keep the shared one.
      const music =
        this.levelDef.id === 'nexus-02' || this.levelDef.id === 'nexus-03'
          ? 'music-n2'
          : this.levelDef.id === 'nexus-01'
            ? 'music-n1'
            : 'music';
      startMusic(this, music);
      setMusicRate(1);
    });
    this.input.keyboard?.on('keydown-M', () => {
      const muted = toggleMute(this);
      bus.emit('toast', { text: muted ? 'Sound muted' : 'Sound on' });
    });
    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
      // Freeze the world (and its tweens) while tuning so the player can't die
      // behind the panel and R can't restart mid-tune (audit P0-05).
      if (this.tuning.isOpen) {
        this.physics.world.pause();
        this.tweens.pauseAll();
        this.player.body.setVelocity(0, 0);
      } else {
        this.physics.world.resume();
        this.tweens.resumeAll();
      }
      input.clearTransient();
    });
  }

  /* ------------------------------------------------------- interaction */

  private handleCoin(coin: Coin): void {
    if (!coin.collect()) return;
    playSfx(this, 'coin', { volume: 0.5, rate: 0.95 + Math.random() * 0.15 });
    gameState.addCoin();
    this.burst(coin.x, coin.y, 0xffd166, 6);
  }

  private handleKey(key: ObjectiveKey): void {
    if (!key.collect()) return;
    if (!gameState.collectKey(key.keyId)) return;
    playSfx(this, 'key', { volume: 0.65 });
    const style = KEY_STYLE[key.keyId];
    const required = this.levelDef.keysRequired ?? 3;
    this.burst(key.x, key.y, style.burst, 14);
    if (!reducedMotionEnabled()) this.cameras.main.shake(60, 0.0025);
    bus.emit('toast', {
      text: `${style.label} ACQUIRED — ${gameState.keys.length}/${required}`,
    });
    this.refreshGoalState(required);
    this.neuralOnKeyCollected();
    // Mid-game beat: the final key destabilizes the relay field (once).
    if (this.levelDef.id === 'nexus-01' && gameState.keys.length >= required) {
      this.playCorruptionSurge();
    }
  }

  /**
   * Corrupted Reality Surge — a short, non-blocking set-piece inside the
   * existing `nexus-01` geometry at the moment the 3rd key is secured.
   * Visual/audio only: no damage, no colliders, no input changes, so it
   * cannot softlock or interrupt a jump (the key pickup moment is safe).
   */
  private playCorruptionSurge(): void {
    if (this.surgePlayed) return;
    this.surgePlayed = true;
    playSfx(this, 'villain', { volume: 0.32 });

    if (!reducedMotionEnabled()) {
      this.cameras.main.shake(170, 0.005);
      this.cameras.main.flash(130, 232, 121, 249);
    }

    // Glitch bars sweep the screen (scroll-fixed, above the playfield).
    const glitch = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    const colors = [0xe879f9, 0xa3e635, 0x22d3ee];
    for (let i = 0; i < 9; i++) {
      const y = Math.random() * GAME.HEIGHT;
      const w = 120 + Math.random() * 520;
      const x = Math.random() * (GAME.WIDTH - w);
      glitch.fillStyle(colors[i % colors.length], 0.28);
      glitch.fillRect(x, y, w, 2 + Math.random() * 5);
    }
    this.tweens.add({ targets: glitch, alpha: 0, duration: 1050, ease: 'Quad.easeOut' });
    this.time.delayedCall(1200, () => glitch.destroy());

    bus.emit('toast', { text: 'CORRUPTION SURGE — RELAY SIGNAL SPIKING' });
    const neural = this.groups.npcs
      .getChildren()
      .find((n) => (n as Npc).npcName === 'NEURAL') as Npc | undefined;
    neural?.say('Corruption surge detected. The relay is close — keep moving, coder.');
    bus.emit('corruption:surge', { levelId: this.levelDef.id });
    if (!this.boss) {
      setMusicRate(1.12);
      this.time.delayedCall(3000, () => setMusicRate(1));
    }
  }

  /** Keep the ROOT-0 Engine screen in sync with the mandatory key count. */
  private refreshGoalState(required: number): void {
    if (required <= 0) return;
    this.level.goal?.setUnlocked(gameState.keys.length >= required);
  }

  /** Goal/terminal contact: gated by mandatory keys when the level requires them. */
  private handleGoal(): void {
    // ROOT-0 gate: shielded in Phases 1–2; Phase 3 + keys opens the Core.
    if (this.boss && !this.boss.defeated && this.boss.phase < 3) {
      const now = this.time.now;
      if (now - this.lastLockedAt >= 1600) {
        this.lastLockedAt = now;
        playSfx(this, 'terminal', { volume: 0.45, rate: 0.8 });
        bus.emit('toast', { text: 'ROOT-0 SHIELD ACTIVE — PATCH ITS ARENA NODES' });
      }
      return;
    }
    const required = this.levelDef.keysRequired ?? 0;
    if (gameState.keys.length < required) {
      this.lockedFeedback(required);
      return;
    }
    this.hitStop(90);
    this.boss?.defeat();
    this.completeLevel();
  }

  /** Full NEURAL context: progress + failure tracking (clamped server-side). */
  private neuralContext(keysCollected: string[]): NeuralContext {
    return {
      section: this.neuralSection(),
      keysCollected,
      keysRequired: this.levelDef.keysRequired ?? 0,
      deaths: this.deathsThisLevel,
      repairedNodes: [...this.repairedNodeLinks],
      failedObstacles: { ...this.failedObstacles },
      playTimeSec: Math.floor(this.levelTimeMs / 1000),
      codeShiftUsage: this.codeShift.usageCount,
    };
  }

  /** Track a failure by obstacle kind; returns an adaptive hint when earned. */
  private recordFailure(kind: 'section' | 'terminal'): string | null {
    const key = kind === 'terminal' ? 'terminal' : `section:${this.lastSection || 'start'}`;
    this.failedObstacles[key] = (this.failedObstacles[key] ?? 0) + 1;
    return adaptiveHintFor({
      deaths: this.deathsThisLevel,
      failedObstacles: this.failedObstacles,
      codeShiftUsage: this.codeShift.usageCount,
      currentLevel: this.levelDef.id,
    });
  }

  /** Show a pending adaptive hint (survives scene restart via this field). */
  private showPendingHint(): void {
    if (!this.pendingHint) return;
    const hint = this.pendingHint;
    this.pendingHint = null;
    this.time.delayedCall(650, () => {
      const neural = this.groups?.npcs
        ?.getChildren()
        .find((n) => (n as Npc).npcName === 'NEURAL') as Npc | undefined;
      neural?.say(hint, 'warm');
      bus.emit('toast', { text: hint });
    });
  }

  /** Current HUD section label, passed as minimal context to NEURAL. */
  private neuralSection(): string {
    if (this.lastSection) return this.lastSection;
    return this.levelDef.sections?.[0]?.label ?? 'nexus';
  }

  /** Optional LLM flavour for NEURAL's first line; authored lines are the fallback. */
  private enhanceNeuralDialogue(): void {
    const required = this.levelDef.keysRequired ?? 0;
    // Key-gated levels only: in keyless levels the authored Patch Node hints
    // must stay first, and a generated greeting could invent a key objective.
    if (required === 0) return;
    const npc = this.groups.npcs
      .getChildren()
      .find((n) => (n as Npc).npcName === 'NEURAL') as Npc | undefined;
    if (!npc) return;
    const token = this.runToken;
    void getNeuralLine('level_start', this.neuralContext([])).then((line) => {
      // Drop replies from a destroyed/restarted attempt.
      if (line && npc.active && token === this.runToken) {
        // Keep the authored tutorial lines after the generated greeting.
        npc.prependLine(line);
      }
    });
  }

  private neuralOnKeyCollected(): void {
    const required = this.levelDef.keysRequired ?? 0;
    if (required === 0) return;
    const token = this.runToken;
    void getNeuralLine('key_collected', this.neuralContext([...gameState.keys])).then((line) => {
      if (line && token === this.runToken && !this.finished) bus.emit('toast', { text: line });
    });
  }

  private neuralOnTerminalLocked(): void {
    const required = this.levelDef.keysRequired ?? 0;
    if (required === 0) return;
    const token = this.runToken;
    void getNeuralLine('terminal_locked', this.neuralContext([...gameState.keys])).then((line) => {
      if (line && token === this.runToken && !this.finished) bus.emit('toast', { text: line });
    });
  }

  private lockedFeedback(required: number): void {
    const now = this.time.now;
    if (now - this.lastLockedAt < 1600) return;
    this.lastLockedAt = now;
    if (!reducedMotionEnabled()) this.cameras.main.shake(90, 0.004);
    this.level.goal?.setUnlocked(false);
    bus.emit('toast', {
      text: `SECURITY LOCKED — ${gameState.keys.length}/${required} KEYS REQUIRED`,
    });
    const neural = this.groups.npcs
      .getChildren()
      .find((n) => (n as Npc).npcName === 'NEURAL') as Npc | undefined;
    const hint = this.recordFailure('terminal');
    if (hint) {
      neural?.say(hint, 'warm');
    } else {
      neural?.setLines([
        'The terminal needs all three keys. Check your objective counter.',
        'Look for the signal that does not match the background pattern.',
      ]);
    }
    this.neuralOnTerminalLocked();
  }

  private handleEnemy(enemy: Enemy): void {
    if (!enemy.alive) return;

    const player = this.player;
    const stomping = player.body.velocity.y > 40 && player.body.bottom <= enemy.body.top + 18;

    if (stomping) {
      playSfx(this, 'stomp', { volume: 0.55 });
      enemy.kill();
      player.bounce();
      this.hitStop(60);
      gameState.addScore(enemy.points);
      this.burst(enemy.x, enemy.y, 0x9a6cff, 8);
      if (!reducedMotionEnabled()) this.cameras.main.shake(70, 0.0035);
      return;
    }

    if (!player.hurt(enemy.x, this.time.now)) return;
    playSfx(this, 'hurt', { volume: 0.5 });
    this.burst(player.x, player.y, 0xff6b6b, 5);
    if (!gameState.loseLife()) this.gameOver();
  }

  private handleSpring(spring: Spring): void {
    const player = this.player;
    // Only launch when not already travelling upward: avoids re-triggering.
    if (player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    player.springBounce();
    this.burst(spring.x, spring.y - 8, 0xff8ba5, 6);
  }

  /** CODE SHIFT (Q): the single authority syncing all debug geometry. */
  private toggleCodeShift(): void {
    if (this.finished || this.dying) return;
    const result = this.codeShift.toggle(this.isEmbeddedInDebugGeometry());
    if (!result.ok) {
      playSfx(this, 'terminal', { volume: 0.35, rate: 0.7 });
      bus.emit('toast', { text: 'SHIFT BLOCKED — MOVE CLEAR OF DEBUG GEOMETRY' });
      return;
    }
    this.syncReality();
    const debug = result.mode === 'debug';
    playSfx(this, 'patch', { volume: 0.4, rate: debug ? 1.3 : 0.85 });
    if (!reducedMotionEnabled()) {
      this.cameras.main.flash(110, ...(debug ? ([34, 211, 238] as const) : ([232, 121, 249] as const)));
    }
    bus.emit('codeshift:changed', { debug });
    bus.emit('toast', { text: debug ? 'DEBUG MODE — HIDDEN ROUTES ONLINE' : 'NORMAL MODE' });
    const phaseBefore = this.boss?.phase;
    this.boss?.onCodeShiftUsed(this.codeShift.usageCount);
    if (this.boss && phaseBefore !== undefined && this.boss.phase > phaseBefore) {
      setMusicRate(1.08);
      bus.emit('toast', { text: 'ROOT-0 DEFENSES ESCALATING — PATCH THE ARENA NODES' });
    }
  }

  /** Apply the current reality to every debug entity atomically. */
  private syncReality(): void {
    const debug = this.codeShift.debug;
    for (const child of this.groups.debugPlatforms.getChildren()) {
      (child as DebugPlatform).setReality(debug);
    }
    for (const child of this.groups.debugHazards.getChildren()) {
      (child as DebugHazard).setReality(debug);
    }
  }

  /**
   * True when the player's body volume is inside a debug platform, so a
   * shift would embed them in (or drop them through) solid geometry.
   * Standing exactly on top (edge contact only) does not count.
   */
  private isEmbeddedInDebugGeometry(): boolean {
    const b = this.player.body;
    const shrink = 4;
    return (this.groups.debugPlatforms.getChildren() as DebugPlatform[]).some((p) => {
      const o = p.body;
      return (
        b.x + shrink < o.x + o.width &&
        b.x + b.width - shrink > o.x &&
        b.y + shrink < o.y + o.height &&
        b.y + b.height - shrink > o.y
      );
    });
  }

  /** Safe Commit: activate a one-shot respawn point for this stage. */
  private handleCheckpoint(checkpoint: Checkpoint): void {
    if (!checkpoint.activate()) return;
    // Player is 32px tall; spawn its centre just above the console base.
    this.respawnPoint = { x: checkpoint.x, y: checkpoint.y - 40 };
    playSfx(this, 'terminal', { volume: 0.5, rate: 1.2 });
    if (!reducedMotionEnabled()) this.cameras.main.flash(90, 126, 242, 208);
    bus.emit('toast', { text: 'SAFE COMMIT — CHECKPOINT ACTIVE' });
  }

  /** HUD location label, driven by each level's `sections` data. */
  private updateSection(): void {
    const sections = this.levelDef.sections;
    if (!sections?.length) return;
    const tileX = this.player.x / GAME.TILE_SIZE;
    let section = sections[0].label;
    for (const entry of sections) {
      if (tileX >= entry.fromX) section = entry.label;
    }
    if (section === this.lastSection) return;
    this.lastSection = section;
    bus.emit('section:changed', { section });
  }

  /** Highlight the nearest unrepaired Patch Node so E is discoverable. */
  private updatePatchPrompt(): void {
    let nearest: PatchNode | undefined;
    let best = Number.POSITIVE_INFINITY;

    // Repaired sequence nodes remain prompt targets while their timed
    // bridge is offline, so E can reactivate it (nearby unrepaired nodes
    // still win by distance).
    const timedOffline =
      this.sequenceLock?.completed &&
      (this.groups.timedBridges.getChildren() as TimedBridge[]).some((b) => !b.online);

    for (const child of this.groups.patchNodes.getChildren()) {
      const node = child as PatchNode;
      node.promptOverride = Boolean(timedOffline && this.levelDef.sequence?.includes(node.linkId));
      if (node.repaired && !node.promptOverride) {
        node.setNearby(false);
        continue;
      }
      const dx = node.x - this.player.x;
      const dy = node.y - GAME.TILE_SIZE / 2 - this.player.y;
      if (Math.abs(dx) > 72 || Math.abs(dy) > 80) {
        node.setNearby(false);
        continue;
      }
      const distance = dx * dx + dy * dy;
      if (distance < best) {
        best = distance;
        nearest = node;
      }
    }

    if (this.nearPatchNode && this.nearPatchNode !== nearest) {
      this.nearPatchNode.setNearby(false);
    }
    this.nearPatchNode = nearest;
    nearest?.setNearby(true);
  }

  /** Advance every online Timed Bridge (occupancy extends expiry). */
  private tickTimedBridges(): void {
    for (const child of this.groups.timedBridges.getChildren()) {
      const bridge = child as TimedBridge;
      if (!bridge.online) continue;
      const pb = this.player.body;
      const bb = bridge.body;
      const occupied =
        pb.x < bb.x + bb.width && pb.x + pb.width > bb.x && pb.y < bb.y + bb.height && pb.y + pb.height > bb.y;
      bridge.tick(this.time.now, occupied);
      if (!bridge.online) bus.emit('toast', { text: 'TEMPORAL BRIDGE EXPIRED' });
    }
  }

  /** Reactivate expired timed bridges (sequence already completed). */
  private reactivateTimedBridges(): void {
    if (!this.sequenceLock?.completed) return;
    let opened = 0;
    for (const child of this.groups.timedBridges.getChildren()) {
      if ((child as TimedBridge).activate()) opened += 1;
    }
    if (opened > 0) {
      playSfx(this, 'patch', { volume: 0.5 });
      bus.emit('toast', { text: 'TEMPORAL BRIDGE REACTIVATED' });
    }
  }

  /** Sequence Lock patch: correct advances, wrong resets the chain. */
  private trySequencePatch(node: PatchNode): void {
    const lock = this.sequenceLock;
    if (!lock) return;
    if (node.repaired) {
      this.reactivateTimedBridges();
      return;
    }
    if (!node.repair()) return;
    this.player.playPatch(this.time.now);
    const result = lock.activate(node.linkId);

    if (result === 'reset') {
      node.setSequenceState('wrong');
      playSfx(this, 'terminal', { volume: 0.4, rate: 0.6 });
      bus.emit('toast', { text: 'SEQUENCE RESET — WRONG ORDER' });
      this.time.delayedCall(380, () => {
        for (const child of this.groups.patchNodes.getChildren()) {
          const n = child as PatchNode;
          if (this.levelDef.sequence?.includes(n.linkId)) n.resetPatch();
        }
      });
      return;
    }
    if (result === 'ignored') return;

    this.patchesRepaired += 1;
    if (!this.repairedNodeLinks.includes(node.linkId)) this.repairedNodeLinks.push(node.linkId);
    node.setSequenceState('correct');
    playSfx(this, 'patch', { volume: 0.5 });
    this.burst(node.x, node.y - 20, 0x7ef2d0, 10);

    if (result === 'complete') {
      let opened = 0;
      for (const child of this.groups.timedBridges.getChildren()) {
        if ((child as TimedBridge).activate()) opened += 1;
      }
      bus.emit('toast', {
        text: opened > 0 ? 'SEQUENCE COMPLETE — TEMPORAL BRIDGE ONLINE' : 'SEQUENCE COMPLETE',
      });
      const neural = this.groups.npcs
        .getChildren()
        .find((n) => (n as Npc).npcName === 'NEURAL') as Npc | undefined;
      neural?.say('Sequence accepted. Temporal bridge is live — move quickly.');
    } else {
      const next = lock.expected?.replace('seq-', '').toUpperCase() ?? '?';
      bus.emit('toast', { text: `SEQUENCE ${lock.progress}/${lock.length} — NEXT: ${next}` });
    }
  }

  /** Run the linked Patch Node repair (E / F / touch E). */
  private tryPatch(): void {
    const node = this.nearPatchNode;
    if (!node) return;
    if (this.sequenceLock && this.levelDef.sequence?.includes(node.linkId)) {
      this.trySequencePatch(node);
      return;
    }
    if (node.repaired) {
      this.reactivateTimedBridges();
      return;
    }
    if (!node.repair()) return;
    this.patchesRepaired += 1;
    if (!this.repairedNodeLinks.includes(node.linkId)) this.repairedNodeLinks.push(node.linkId);
    const bossPhaseBefore = this.boss?.phase;
    this.boss?.onPatchRepaired(this.patchesRepaired);
    if (this.boss && bossPhaseBefore !== undefined && this.boss.phase > bossPhaseBefore) {
      setMusicRate(1.15);
      bus.emit('toast', { text: 'ROOT-0 SHIELD DOWN — THE CORE IS EXPOSED' });
    }
    this.player.playPatch(this.time.now);

    const linked = (this.groups.bridges.getChildren() as PatchBridge[])
      .filter((bridge) => bridge.linkId === node.linkId)
      .sort((a, b) => a.x - b.x);

    let opened = 0;
    linked.forEach((bridge, i) => {
      if (!bridge.repair(i * 45)) return;
      opened += 1;
      this.burst(bridge.x, bridge.y - 14, 0x22d3ee, 12);
    });

    // Energy bolt from the node to the first linked bridge segment.
    const first = linked[0];
    if (first) {
      const fromX = node.x;
      const fromY = node.y - 24;
      const toX = first.x - first.displayWidth / 2;
      const toY = first.y - 16;
      const len = Math.hypot(toX - fromX, toY - fromY);
      if (len > 8) {
        const bolt = this.add
          .rectangle((fromX + toX) / 2, (fromY + toY) / 2, len, 3, 0x7ef2d0, 0.9)
          .setDepth(DEPTH.effects)
          .setRotation(Math.atan2(toY - fromY, toX - fromX));
        this.tweens.add({
          targets: bolt,
          alpha: 0,
          scaleY: 0.2,
          duration: 320,
          ease: 'Quad.easeOut',
          onComplete: () => bolt.destroy(),
        });
      }
    }

    playSfx(this, 'patch', { volume: 0.55 });
    playSfx(this, 'terminal', { volume: 0.3, rate: 1.35 });
    if (!reducedMotionEnabled()) {
      this.cameras.main.flash(110, 34, 211, 238);
      this.cameras.main.shake(70, 0.0025);
      // Small repair zoom pulse (returns to 1.0; boss zoom is Ending-only).
      this.cameras.main.zoomTo(1.05, 120);
      this.time.delayedCall(150, () => this.cameras.main.zoomTo(1, 180));
    }
    bus.emit('toast', {
      text: opened > 0 ? 'PATCH COMPLETE - DATA BRIDGE ONLINE' : 'PATCH COMPLETE',
    });
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(): void {
    if (this.dying || this.finished) return;
    this.dying = true;

    this.player.kill();
    this.deathsThisLevel += 1;
    this.pendingHint = this.recordFailure('section') ?? this.pendingHint;
    const alive = gameState.loseLife();
    if (!reducedMotionEnabled()) this.cameras.main.shake(140, 0.009);

    this.time.delayedCall(780, () => {
      if (!alive) {
        this.gameOver();
        return;
      }

      // After a Safe Commit, keep the current world (repaired bridges, keys
      // and coins) and restore the player at the checkpoint.
      if (this.respawnPoint) {
        this.dying = false;
        this.player.respawn(this.respawnPoint.x, this.respawnPoint.y);
        this.cameras.main.centerOn(this.player.x, this.player.y);
        input.clearTransient();
        bus.emit('toast', { text: 'RESTORED FROM SAFE COMMIT - KEEP GOING' });
        this.showPendingHint();
        return;
      }

      gameState.prepareRestart();
      this.scene.restart({ levelId: this.levelDef.id });
    });
  }

  private gameOver(): void {
    if (this.finished) return;
    this.time.delayedCall(120, () => this.finishRun('gameover'));
  }

  private completeLevel(): void {
    if (this.finished || this.dying) return;
    this.finished = true;

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;
    this.level.goal?.setUnlocked(true);

    this.finalRank = rankFor({
      timeMs: this.levelTimeMs,
      deaths: this.deathsThisLevel,
      keysCollected: gameState.keys.length,
      keysRequired: this.levelDef.keysRequired ?? 0,
      patchesRepaired: this.patchesRepaired,
      secrets: this.secretsFound,
    });
    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.levelScore,
      timeMs: Math.round(this.levelTimeMs),
      rank: this.finalRank,
    });

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.levelScore,
      lives: gameState.lives,
    });

    playSfx(this, 'terminal', { volume: 0.65 });
    this.player.victory();
    this.burst(this.player.x, this.player.y - 24, 0x7ef2d0, 18);
    if (!reducedMotionEnabled()) this.cameras.main.flash(180, 255, 255, 255);

    this.time.delayedCall(550, () => this.finishRun('complete'));
  }

  private finishRun(outcome: RunResult['outcome']): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.levelScore,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
      timeMs: Math.round(this.levelTimeMs),
      deaths: this.deathsThisLevel,
      keysCollected: gameState.keys.length,
      patchesRepaired: this.patchesRepaired,
      secrets: this.secretsFound,
      rank: outcome === 'complete' ? this.finalRank : undefined,
    };

    this.scene.stop(SCENES.HUD);
    // Only the final level (nexus-02) rolls the scripted Ending; level 1
    // hands off to the Result screen so the player can continue the campaign.
    if (outcome === 'complete' && this.levelDef.finale) {
      this.scene.start(SCENES.ENDING, result);
      return;
    }
    this.scene.start(SCENES.RESULT, result);
  }

  private pauseGame(): void {
    if (this.finished || this.dying) return;
    // ESC/P while the tuning panel is open just closes the panel.
    if (this.tuning?.isOpen) {
      this.tuning.toggle();
      this.physics.world.resume();
      this.tweens.resumeAll();
      input.clearTransient();
      return;
    }
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* -------------------------------------------------------- platform ride */

  /**
   * Carry whoever stands on a moving platform by its per-frame motion.
   *
   * We cannot use `platform.body.deltaX()` here: Arcade resets its delta after
   * the physics step, so by the time the scene's `update` runs it is always 0.
   * Instead we remember where each platform was last frame and move the rider
   * by the difference.
   */
  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      if (!body.blocked.down) continue;
      if (Math.abs(body.bottom - platformBody.top) > 8) continue;
      if (body.right <= platformBody.left || body.left >= platformBody.right) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  /**
   * Centralized hit-stop: brief physics slowdown, single owner timer,
   * always restored (also on shutdown). Reduced Motion skips it.
   */
  private hitStop(ms = 60): void {
    if (reducedMotionEnabled()) return;
    this.physics.world.timeScale = 0.05;
    this.hitStopTimer?.remove(false);
    this.hitStopTimer = this.time.delayedCall(ms, () => {
      this.physics.world.timeScale = 1;
      this.hitStopTimer = undefined;
    });
  }

  /** Landing/jump dust from grounded transitions (no new timers). */
  private trackGroundDust(): void {
    const grounded = this.player.body.blocked.down;
    const vy = this.player.body.velocity.y;
    if (grounded && !this.prevGrounded && this.prevVy > 160) {
      this.burst(this.player.x, this.player.y + 16, 0x9fb4cc, 6);
    } else if (!grounded && this.prevGrounded && vy < -120) {
      this.burst(this.player.x, this.player.y + 16, 0x9fb4cc, 4);
    }
    this.prevGrounded = grounded;
    this.prevVy = vy;
  }

  private burst(x: number, y: number, tint: number, quantity: number): void {
    const emitter = this.burstEmitter;
    if (emitter?.active) {
      emitter.setPosition(x, y);
      emitter.setParticleTint(tint);
      emitter.explode(quantity);
      return;
    }
    // Fallback (pool not ready): one-off emitter, as before.
    const once = this.add.particles(x, y, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    once.setDepth(DEPTH.effects);
    once.explode(quantity);
    this.time.delayedCall(700, () => once.destroy());
  }
}
