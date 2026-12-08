import { describe, expect, it } from 'vitest';
import { CodeShiftController } from '@/systems/CodeShift';

describe('CodeShiftController', () => {
  it('starts in Normal and toggles both ways, counting successful shifts', () => {
    const c = new CodeShiftController();
    expect(c.mode).toBe('normal');
    expect(c.debug).toBe(false);

    const r1 = c.toggle(false);
    expect(r1).toEqual({ ok: true, mode: 'debug' });
    expect(c.usageCount).toBe(1);

    const r2 = c.toggle(false);
    expect(r2).toEqual({ ok: true, mode: 'normal' });
    expect(c.usageCount).toBe(2);
  });

  it('refuses to shift while embedded, leaving state and count unchanged', () => {
    const c = new CodeShiftController();
    const r = c.toggle(true);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('embedded');
    expect(c.mode).toBe('normal');
    expect(c.usageCount).toBe(0);

    c.toggle(false); // to debug
    const r2 = c.toggle(true); // embedded in debug geometry
    expect(r2.ok).toBe(false);
    expect(c.mode).toBe('debug');
    expect(c.usageCount).toBe(1);
  });

  it('reset returns to Normal and clears usage', () => {
    const c = new CodeShiftController();
    c.toggle(false);
    c.toggle(false);
    c.reset();
    expect(c.mode).toBe('normal');
    expect(c.usageCount).toBe(0);
  });
});
