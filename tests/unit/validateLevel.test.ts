import { describe, expect, it } from 'vitest';
import { ENTITY_TYPES } from '@/data/entityTypes';
import { validateLevel } from '@/utils/validateLevel';

function level(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: '1-1',
    world: 1,
    name: 'Test Level',
    playerStart: { x: 1, y: 1 },
    legend: { '#': 'solid', '^': 'spike' },
    map: ['#####', '#...#', '#...#', '#####'],
    objects: [{ type: 'goal', x: 3, y: 2 }],
    ...overrides,
  };
}

describe('validateLevel', () => {
  it('accepts a well-formed level', () => {
    const { errors, warnings } = validateLevel(level(), 'ok.json');
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it('rejects ragged rows', () => {
    const { errors } = validateLevel(level({ map: ['#####', '#...'] }));
    expect(errors.join('\n')).toContain('all rows must match');
  });

  it('rejects characters missing from the legend', () => {
    const { errors } = validateLevel(level({ map: ['#####', '#..X#', '#####', '#####'] }));
    expect(errors.join('\n')).toContain('"X"');
  });

  it('rejects a spawn inside a solid tile', () => {
    const { errors } = validateLevel(level({ playerStart: { x: 0, y: 0 } }));
    expect(errors.join('\n')).toContain('inside a solid tile');
  });

  it('rejects a level with no goal', () => {
    const { errors } = validateLevel(level({ objects: [] }));
    expect(errors.join('\n')).toContain('no `goal`');
  });

  it('rejects an unknown tile kind', () => {
    const { errors } = validateLevel(level({ legend: { '#': 'lava' } }));
    expect(errors.join('\n')).toContain('unknown tile kind');
  });

  it('warns about objects outside the map', () => {
    const { errors, warnings } = validateLevel(
      level({
        objects: [
          { type: 'goal', x: 3, y: 2 },
          { type: 'coin', x: 99, y: 2 },
        ],
      }),
    );
    expect(errors).toEqual([]);
    expect(warnings.join('\n')).toContain('outside the map');
  });

  it('rejects non-object input without throwing', () => {
    const { errors } = validateLevel(null);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects an empty map', () => {
    const { errors } = validateLevel(level({ map: [] }));
    expect(errors.join('\n')).toContain('non-empty');
  });

  it('rejects a spawn on a spike tile', () => {
    const { errors } = validateLevel(
      level({ map: ['#####', '#^..#', '#...#', '#####'], playerStart: { x: 1, y: 1 } }),
    );
    expect(errors.join('\n')).toContain('on a spike tile');
  });

  it('warns about objects embedded in solid tiles', () => {
    const { warnings } = validateLevel(
      level({
        objects: [
          { type: 'goal', x: 3, y: 2 },
          { type: 'coin', x: 0, y: 1 },
        ],
      }),
    );
    expect(warnings.join('\n')).toContain('embedded in a solid tile');
  });

  it('warns about an unknown theme', () => {
    const { warnings } = validateLevel(level({ theme: 'lava-world' }));
    expect(warnings.join('\n')).toContain('unknown theme');
  });

  it('rejects unknown object types when a type list is supplied', () => {
    const { errors } = validateLevel(
      level({
        objects: [
          { type: 'goal', x: 3, y: 2 },
          { type: 'enemy.waker', x: 2, y: 2 },
        ],
      }),
      'types.json',
      ['goal', 'coin'],
    );
    expect(errors.join('\n')).toContain('unknown type "enemy.waker"');
  });

  it('accepts the Coders Assemble key types from ENTITY_TYPES', () => {
    const { errors } = validateLevel(
      level({
        objects: [
          { type: 'goal', x: 3, y: 2 },
          { type: 'key.access', x: 2, y: 1 },
          { type: 'key.override', x: 2, y: 2 },
          { type: 'key.root', x: 1, y: 2 },
        ],
      }),
      'nexus.json',
      ENTITY_TYPES,
    );
    expect(errors).toEqual([]);
  });
});
