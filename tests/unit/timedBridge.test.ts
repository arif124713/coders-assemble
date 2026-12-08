import { describe, expect, it } from 'vitest';
import { TimedBridgeTimer } from '@/systems/TimedBridge';

describe('TimedBridgeTimer', () => {
  it('runs, warns in the last window, then expires', () => {
    const t = new TimedBridgeTimer(8000);
    expect(t.poll(0, false)).toBe('inactive');
    t.start(1000);
    expect(t.remaining(1000)).toBe(8000);
    expect(t.poll(5000, false)).toBe('running');
    expect(t.poll(7500, false)).toBe('warning');
    expect(t.poll(8999, false)).toBe('warning');
    expect(t.poll(9000, false)).toBe('expired');
    expect(t.active).toBe(false);
    expect(t.poll(9500, false)).toBe('inactive');
  });

  it('extends once by the grace window while occupied, then expires', () => {
    const t = new TimedBridgeTimer(8000, 2000);
    t.start(0);
    expect(t.poll(8000, true)).toBe('extended');
    expect(t.remaining(8000)).toBe(2000);
    expect(t.poll(9000, true)).toBe('warning');
    expect(t.poll(10000, true)).toBe('expired');
  });

  it('does not extend when unoccupied at expiry', () => {
    const t = new TimedBridgeTimer(1000, 500);
    t.start(0);
    expect(t.poll(1000, false)).toBe('expired');
    expect(t.remaining(1000)).toBe(0);
  });

  it('reset deactivates and a restart re-arms the grace', () => {
    const t = new TimedBridgeTimer(1000, 250);
    t.start(0);
    expect(t.poll(1000, true)).toBe('extended');
    t.reset();
    expect(t.active).toBe(false);
    t.start(5000);
    expect(t.poll(6000, true)).toBe('extended');
  });
});
