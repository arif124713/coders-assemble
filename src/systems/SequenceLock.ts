/**
 * Sequence Lock — pure ordered-activation logic (no Phaser).
 *
 * Correct node advances, wrong node resets progress to zero, completion
 * latches. GameScene owns all visuals/audio; this class owns only state,
 * so the rules are unit-testable without a scene.
 */
export type SequenceResult = 'advance' | 'complete' | 'reset' | 'ignored';

export class SequenceLock {
  progress = 0;
  completed = false;

  constructor(private readonly sequence: readonly string[]) {}

  get length(): number {
    return this.sequence.length;
  }

  /** The link id expected next, or null when idle/complete/empty. */
  get expected(): string | null {
    if (this.completed || this.sequence.length === 0) return null;
    return this.sequence[this.progress] ?? null;
  }

  activate(linkId: string): SequenceResult {
    if (this.completed || this.sequence.length === 0) return 'ignored';
    if (linkId === this.sequence[this.progress]) {
      this.progress += 1;
      if (this.progress >= this.sequence.length) {
        this.completed = true;
        return 'complete';
      }
      return 'advance';
    }
    this.progress = 0;
    return 'reset';
  }

  reset(): void {
    this.progress = 0;
    this.completed = false;
  }
}
