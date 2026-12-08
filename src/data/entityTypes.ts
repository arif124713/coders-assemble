/**
 * Pure-data list of every entity type string registered in
 * `src/content/index.ts`. Kept Phaser-free so the level validator CLI
 * (plain Node) can reject unknown object types in level JSON.
 * Keep in sync with registrations in `src/content/index.ts`.
 */
export const ENTITY_TYPES: readonly string[] = [
  'bridge.timed',
  'checkpoint',
  'coin',
  'enemy.walker',
  'goal',
  'hazard.debug',
  'key.access',
  'key.override',
  'key.root',
  'npc.keeper',
  'platform.debug',
  'platform.moving',
  'patch.bridge',
  'patch.node',
];
