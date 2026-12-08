import { registerEntity } from '@/core/Registry';
import { Checkpoint } from '@/entities/Checkpoint';
import { Coin } from '@/entities/Coin';
import { DebugHazard } from '@/entities/DebugHazard';
import { DebugPlatform } from '@/entities/DebugPlatform';
import { Goal } from '@/entities/Goal';
import { MovingPlatform } from '@/entities/MovingPlatform';
import { Npc } from '@/entities/Npc';
import { ObjectiveKey } from '@/entities/ObjectiveKey';
import { PatchBridge } from '@/entities/PatchBridge';
import { PatchNode } from '@/entities/PatchNode';
import { TimedBridge } from '@/entities/TimedBridge';
import { Walker } from '@/entities/enemies/Walker';

/**
 * ┌──────────────────────────────────────────────────────────────────┐
 * │  YOUR GAME LIVES HERE                                            │
 * └──────────────────────────────────────────────────────────────────┘
 *
 * Every object in a level JSON is created by a factory registered below.
 * `"type": "coin"` in JSON -> the coin factory -> `new Coin(...)`.
 *
 * The built-ins are registered first. Add your own in the PARTICIPANT ZONE.
 *
 * The factory receives pixel coordinates (the level loader has already
 * converted the tile position for you).
 */

/* ------------------------------------------------------------ built-ins */

registerEntity('coin', (scene, spec) => new Coin(scene, spec.x, spec.y));

// Coders Assemble mandatory security keys (distinct identity + colour each).
registerEntity('key.access', (scene, spec) => new ObjectiveKey(scene, spec.x, spec.y, 'access'));
registerEntity('key.override', (scene, spec) => new ObjectiveKey(scene, spec.x, spec.y, 'override'));
registerEntity('key.root', (scene, spec) => new ObjectiveKey(scene, spec.x, spec.y, 'root'));

registerEntity('enemy.walker', (scene, spec) => new Walker(scene, spec.x, spec.y));

registerEntity('goal', (scene, spec) => {
  return new Goal(scene, spec.x, spec.y, {
    style: spec.style === 'terminal' ? 'terminal' : 'flag',
    label: typeof spec.label === 'string' ? spec.label : undefined,
  });
});

registerEntity('platform.moving', (scene, spec) => {
  return new MovingPlatform(scene, spec.x, spec.y, {
    dx: Number(spec.dx ?? 0),
    dy: Number(spec.dy ?? 0),
    speed: Number(spec.speed ?? 80),
  });
});

// Coders Assemble original mechanic: repair consoles that bring data bridges
// online. The link string pairs a node with one or more bridges.
registerEntity('patch.node', (scene, spec) => {
  return new PatchNode(scene, spec.x, spec.y, String(spec.link ?? 'default'));
});

registerEntity('patch.bridge', (scene, spec) => {
  return new PatchBridge(scene, spec.x, spec.y, {
    linkId: String(spec.link ?? 'default'),
    width: Math.max(1, Number(spec.width ?? 4)),
  });
});

// Safe Commit checkpoint: a one-shot respawn point for the current stage.
registerEntity('checkpoint', (scene, spec) => new Checkpoint(scene, spec.x, spec.y));

// CODE SHIFT: reality-dependent geometry (see systems/CodeShift.ts).
registerEntity('platform.debug', (scene, spec) => {
  return new DebugPlatform(scene, spec.x, spec.y, Math.max(1, Number(spec.width ?? 3)));
});
registerEntity('hazard.debug', (scene, spec) => new DebugHazard(scene, spec.x, spec.y));

// Temporary bridge: online for durationMs after its Sequence Lock completes.
registerEntity('bridge.timed', (scene, spec) => {
  return new TimedBridge(scene, spec.x, spec.y, {
    linkId: String(spec.link ?? 'timed'),
    width: Math.max(1, Number(spec.width ?? 4)),
    durationMs: Number(spec.durationMs ?? 8000),
  });
});

registerEntity('npc.keeper', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Keeper'),
    lines: Array.isArray(spec.lines) ? spec.lines.map(String) : [],
    // Optional: `"texture": "npc-smith"` in level JSON after preloading
    // `assets/npc-smith.png`. See docs/CHARACTERS.md.
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  });
});

/* ------------------------------------------------- PARTICIPANT ZONE ___ */

// TODO(workshop): register your NPC here (challenge 1).
// TODO(workshop): register your enemy here (challenge 2).
// TODO(workshop): register your collectible here (challenge 6).
//
// One line each. The walkthroughs are in docs/CHALLENGES.md.
//
// Pattern:
//   import { MyThing } from '@/entities/MyThing';
//   registerEntity('my.thing', (scene, spec) => new MyThing(scene, spec.x, spec.y));

/**
 * A second NPC type. Copy this pattern for your own characters.
 *
 *   import { Npc } from '@/entities/Npc';
 *
 *   registerEntity('npc.smith', (scene, spec) =>
 *     new Npc(scene, spec.x, spec.y, {
 *       name: 'Smith',
 *       lines: ['I fix things.', 'Mostly things I broke.'],
 *     }),
 *   );
 *
 * Then in any level JSON:
 *
 *   { "type": "npc.smith", "x": 12, "y": 13 }
 */

/**
 * Your first enemy. Copy `Walker` (src/entities/enemies/Walker.ts) to a new
 * file, change how it moves, then register it here.
 *
 *   import { MySlime } from '@/entities/enemies/MySlime';
 *   registerEntity('enemy.slime', (scene, spec) => new MySlime(scene, spec.x, spec.y));
 */

// Nothing else needed: importing this file runs the registrations.
