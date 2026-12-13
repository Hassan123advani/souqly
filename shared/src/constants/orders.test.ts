import { describe, expect, it } from 'vitest';
import { BUYER_ORDER_TABS, canTransition, ORDER_STATUSES, ORDER_TRANSITIONS, TRACKING_STEPS } from './orders';

describe('order lifecycle', () => {
  it('has a transition entry for every status and only known targets', () => {
    expect(Object.keys(ORDER_TRANSITIONS).sort()).toEqual([...ORDER_STATUSES].sort());
    for (const targets of Object.values(ORDER_TRANSITIONS)) {
      for (const t of targets) expect(ORDER_STATUSES).toContain(t);
    }
  });

  it('treats cancelled and refunded as terminal', () => {
    expect(ORDER_TRANSITIONS.cancelled).toEqual([]);
    expect(ORDER_TRANSITIONS.refunded).toEqual([]);
  });

  it('does not allow skipping or going backwards', () => {
    expect(canTransition('placed', 'shipped')).toBe(false);
    expect(canTransition('delivered', 'packed')).toBe(false);
    expect(canTransition('shipped', 'cancelled')).toBe(false);
  });

  it('lets every tracking step follow the one before it', () => {
    for (let i = 1; i < TRACKING_STEPS.length; i++) {
      const prev = TRACKING_STEPS[i - 1]!;
      const next = TRACKING_STEPS[i]!;
      expect(ORDER_TRANSITIONS[prev]).toContain(next);
    }
  });

  it('shows each status in exactly one buyer tab', () => {
    const all = Object.values(BUYER_ORDER_TABS).flat();
    expect([...all].sort()).toEqual([...ORDER_STATUSES].sort());
  });
});
