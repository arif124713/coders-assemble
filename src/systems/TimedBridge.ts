/**
 * Timed Bridge countdown — pure timing logic (no Phaser).
 *
 * `poll(now, occupied)` returns the bridge state at a supplied clock:
 * running → warning (last 2 s) → expired, with a one-time grace extension
 * while a player is standing on it so expiry can never cause an
 * unavoidable death mid-bridge.
 */
export type TimedBridgeState = 'inactive' | 'running' | 'warning' | 'extended' | 'expired';

export class TimedBridgeTimer {
  active = false;
  private expiresAt = 0;
  private graceUsed = false;

  constructor(
    readonly durationMs = 8000,
    readonly graceMs = 2000,
    readonly warningMs = 2000,
  ) {}

  start(now: number): void {
    this.active = true;
    this.graceUsed = false;
    this.expiresAt = now + this.durationMs;
  }

  remaining(now: number): number {
    return this.active ? Math.max(0, this.expiresAt - now) : 0;
  }

  poll(now: number, occupied: boolean): TimedBridgeState {
    if (!this.active) return 'inactive';
    const left = this.expiresAt - now;
    if (left > this.warningMs) return 'running';
    if (left > 0) return 'warning';
    if (occupied && !this.graceUsed) {
      this.graceUsed = true;
      this.expiresAt = now + this.graceMs;
      return 'extended';
    }
    this.active = false;
    return 'expired';
  }

  reset(): void {
    this.active = false;
    this.graceUsed = false;
  }
}
