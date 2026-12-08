import { describe, expect, it } from 'vitest';
import { SequenceLock } from '@/systems/SequenceLock';

describe('SequenceLock', () => {
  it('advances in order and completes', () => {
    const lock = new SequenceLock(['seq-a', 'seq-b', 'seq-c']);
    expect(lock.expected).toBe('seq-a');
    expect(lock.activate('seq-a')).toBe('advance');
    expect(lock.progress).toBe(1);
    expect(lock.activate('seq-b')).toBe('advance');
    expect(lock.activate('seq-c')).toBe('complete');
    expect(lock.completed).toBe(true);
    expect(lock.expected).toBeNull();
  });

  it('wrong order resets progress to zero', () => {
    const lock = new SequenceLock(['a', 'b', 'c']);
    lock.activate('a');
    expect(lock.activate('c')).toBe('reset');
    expect(lock.progress).toBe(0);
    expect(lock.completed).toBe(false);
    // First element again counts as a fresh start only when re-activated.
    expect(lock.activate('a')).toBe('advance');
  });

  it('ignores activations after completion and handles empty sequences', () => {
    const lock = new SequenceLock(['a']);
    expect(lock.activate('a')).toBe('complete');
    expect(lock.activate('a')).toBe('ignored');
    const empty = new SequenceLock([]);
    expect(empty.activate('a')).toBe('ignored');
    expect(empty.expected).toBeNull();
  });

  it('reset clears progress and completion', () => {
    const lock = new SequenceLock(['a', 'b']);
    lock.activate('a');
    lock.activate('b');
    lock.reset();
    expect(lock.progress).toBe(0);
    expect(lock.completed).toBe(false);
    expect(lock.expected).toBe('a');
  });
});
