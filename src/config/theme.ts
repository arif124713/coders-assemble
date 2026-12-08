import type { Theme, ThemeName } from '@/types';

/**
 * Visual themes. A level picks one with `"theme": "cave"`.
 *
 * Colours are plain numbers so you can pass them straight to Phaser.
 * Add a theme here and it is instantly usable in any level JSON.
 */
export const THEMES: Record<ThemeName, Theme> = {
  // TODO(workshop): add your own theme here (challenge 7).
  meadow: {
    sky: 0x7dc4e8,
    hillFar: 0x9fd39a,
    hillNear: 0x6fb56a,
    cloud: 0xf6fbff,
    accent: 0x3f8f4a,
  },
  cave: {
    sky: 0x191a2b,
    hillFar: 0x2b2d46,
    hillNear: 0x3a3d5c,
    cloud: 0x4b4e73,
    accent: 0x8f7bd8,
  },
  dusk: {
    sky: 0x3b2b57,
    hillFar: 0x5b3f74,
    hillNear: 0x7c4f7e,
    cloud: 0xf0b8a8,
    accent: 0xe38f5c,
  },
  // Decodify: Coders Assemble — dark navy Nexus, steel-blue tiles.
  nexus: {
    sky: 0x0d1526,
    hillFar: 0x16263f,
    hillNear: 0x1f3a5c,
    cloud: 0x35507a,
    accent: 0x22d3ee,
    tileStyle: 'nexus',
  },
  // Level 2 — deeper violet network with magenta packet lights.
  network: {
    sky: 0x140f2b,
    hillFar: 0x241a4a,
    hillNear: 0x35246b,
    cloud: 0x6d4ac2,
    accent: 0xe879f9,
    tileTint: 0xd8c9ff,
    tileStyle: 'nexus',
  },
};

export function resolveTheme(name?: string): Theme {
  if (name && name in THEMES) return THEMES[name as ThemeName];
  return THEMES.meadow;
}
