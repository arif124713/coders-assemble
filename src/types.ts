/**
 * Shared, framework-free types.
 *
 * Everything here is data only. Nothing in this file imports Phaser, which is
 * why the level validator and the unit tests can use it in plain Node.
 */

/** The kinds of tile the level loader understands. */
export type TileKind = 'solid' | 'oneway' | 'spike' | 'spring';

/** A point in **tile** units (fractional values are allowed). */
export interface TilePoint {
  x: number;
  y: number;
}

/**
 * One thing to place in a level. `type` is looked up in the entity registry,
 * so participants add new object types without touching the loader.
 */
export interface SpawnSpec {
  type: string;
  x: number;
  y: number;
  [key: string]: unknown;
}

/**
 * A level is plain JSON: a rectangular ASCII map plus a list of objects.
 * See docs/LEVEL_FORMAT.md for a guided tour.
 */
export interface LevelDef {
  id: string;
  world: number;
  name: string;
  /** Visual theme. Defaults to `meadow`. */
  theme?: ThemeName;
  /** Optional override; defaults to GAME.TILE_SIZE (32). */
  tileSize?: number;
  /** Where the player appears, in tile units. */
  playerStart: TilePoint;
  /** Maps single characters in `map` to a tile kind. Unlisted chars are empty. */
  legend: Record<string, TileKind>;
  /** Equal-length rows of characters. */
  map: string[];
  /** Enemies, coins, NPCs, the goal, platforms… */
  objects?: SpawnSpec[];
  /** Short line shown when the level starts. */
  hint?: string;
  /** Mandatory objective keys required before the goal activates (Coders Assemble). */
  keysRequired?: number;
  /** HUD location labels, ordered left-to-right by `fromX` (tile units). */
  sections?: Array<{ fromX: number; label: string }>;
  /** This is the final level: completion plays the Ending sequence. */
  finale?: boolean;
  /** ROOT-0 boss level (nexus-03): spawn boss, gate the goal on defeat. */
  boss?: boolean;
  /** Ordered Patch Node link ids forming a Sequence Lock (nexus-02+). */
  sequence?: string[];
}

/** The three security keys of Decodify: Coders Assemble (see ObjectiveKey entity). */
export type ObjectiveKeyId = 'access' | 'override' | 'root';

export type ThemeName = 'meadow' | 'cave' | 'dusk' | 'nexus' | 'network';

/** Theme colours + which tile textures to draw. */
export interface Theme {
  sky: number;
  hillFar: number;
  hillNear: number;
  cloud: number;
  accent: number;
  /** Optional tint multiplied over solid/one-way tile art (undefined = none). */
  tileTint?: number;
  /** Which tile art family to use. Defaults to the starter's grass/dirt. */
  tileStyle?: 'grass' | 'nexus';
}

/** Payloads for the global event bus. Add your own events here. */
export interface GameEvents {
  'coins:changed': { coins: number };
  'lives:changed': { lives: number };
  'score:changed': { score: number };
  'level:started': {
    levelId: string;
    name: string;
    hint?: string;
    lives: number;
    coins: number;
    score: number;
  };
  'level:complete': { levelId: string; coins: number; score: number; lives: number };
  'objective:key-collected': { keyId: ObjectiveKeyId; keys: ObjectiveKeyId[] };
  'section:changed': { section: string };
  'game:over': { levelId: string; coins: number; score: number };
  toast: { text: string };
  'corruption:surge': { levelId: string };
  'codeshift:changed': { debug: boolean };
  'neural:status': { online: boolean };
  'boss:phase': { phase: number };
  'tuning:changed': { key: string; value: number };
}

/** Result handed to the ResultScene. */
export interface RunResult {
  outcome: 'complete' | 'gameover';
  levelId: string;
  coins: number;
  score: number;
  lives: number;
  /** Debug Protocol stats (optional: older paths may omit them). */
  timeMs?: number;
  deaths?: number;
  keysCollected?: number;
  patchesRepaired?: number;
  secrets?: number;
  rank?: 'S' | 'A' | 'B' | 'C';
}
