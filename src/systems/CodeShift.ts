/**
 * CODE SHIFT — the two-reality controller (pure logic, no Phaser).
 *
 * One authoritative state: `normal` or `debug`. The GameScene syncs every
 * debug entity's collision + visibility from this state in a single pass,
 * so the two can never drift apart. A shift is refused while the player
 * is embedded in debug geometry (see `toggle(embedded)`), which prevents
 * trapping the player inside a platform that just became solid (or
 * dropping them when one becomes intangible mid-volume).
 */
export type RealityMode = 'normal' | 'debug';

export interface ShiftResult {
  ok: boolean;
  mode: RealityMode;
  reason?: 'embedded';
}

export class CodeShiftController {
  mode: RealityMode = 'normal';
  /** Successful shifts this attempt (NEURAL context + boss Phase 2 gate). */
  usageCount = 0;

  get debug(): boolean {
    return this.mode === 'debug';
  }

  toggle(embedded: boolean): ShiftResult {
    if (embedded) {
      return { ok: false, mode: this.mode, reason: 'embedded' };
    }
    this.mode = this.mode === 'debug' ? 'normal' : 'debug';
    this.usageCount += 1;
    return { ok: true, mode: this.mode };
  }

  reset(): void {
    this.mode = 'normal';
    this.usageCount = 0;
  }
}
