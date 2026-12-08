import { describe, expect, it } from 'vitest';
import { adaptiveHintFor, sanitizeNeuralText } from '@/ai/neural';

describe('sanitizeNeuralText', () => {
  it('strips control characters and collapses whitespace', () => {
    expect(sanitizeNeuralText('  hello\t\n  world  ')).toBe('hello world');
    expect(sanitizeNeuralText('abc')).toBe('a b c');
  });

  it('caps output at 35 words and nulls empty results', () => {
    const long = Array.from({ length: 60 }, () => 'word').join(' ');
    expect(sanitizeNeuralText(long)?.split(' ')).toHaveLength(35);
    expect(sanitizeNeuralText('   ')).toBeNull();
    expect(sanitizeNeuralText('')).toBeNull();
  });
});

describe('adaptiveHintFor thresholds', () => {
  const base = { deaths: 0, failedObstacles: {} as Record<string, number>, codeShiftUsage: 1, currentLevel: 'nexus-01' };

  it('returns null below every threshold', () => {
    expect(adaptiveHintFor(base)).toBeNull();
    expect(adaptiveHintFor({ ...base, deaths: 4 })).toBeNull();
    expect(adaptiveHintFor({ ...base, failedObstacles: { 'section:STARK LAB': 2 } })).toBeNull();
  });

  it('hints after repeated deaths in one section', () => {
    const hint = adaptiveHintFor({ ...base, failedObstacles: { 'section:RELAY CORE': 3 } });
    expect(hint).toContain('keeps catching you');
  });

  it('hints after repeated locked-terminal touches', () => {
    const hint = adaptiveHintFor({ ...base, failedObstacles: { terminal: 2 } });
    expect(hint).toContain('terminal');
  });

  it('hints at five deaths total', () => {
    expect(adaptiveHintFor({ ...base, deaths: 5 })).toContain('debugging');
  });

  it('suggests CODE SHIFT in later levels when never used', () => {
    const hint = adaptiveHintFor({ ...base, codeShiftUsage: 0, currentLevel: 'nexus-02' });
    expect(hint).toContain('CODE SHIFT');
    expect(adaptiveHintFor({ ...base, codeShiftUsage: 0, currentLevel: 'nexus-01' })).toBeNull();
  });
});
