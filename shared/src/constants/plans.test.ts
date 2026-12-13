import { describe, expect, it } from 'vitest';
import { normalizePlan, PLAN_FEATURES, PLAN_ORDER, PLANS, planRank, requiredPlanFor } from './plans';

describe('seller plans', () => {
  it('orders plans by price', () => {
    const prices = PLAN_ORDER.map((p) => PLANS[p].priceMinor);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(planRank('free')).toBeLessThan(planRank('pro'));
    expect(planRank('pro')).toBeLessThan(planRank('premium'));
  });

  it('defines every feature for every plan', () => {
    for (const plan of PLAN_ORDER) {
      expect(Object.keys(PLANS[plan].features).sort()).toEqual([...PLAN_FEATURES].sort());
    }
  });

  it('never takes a feature away when moving to a higher plan', () => {
    for (let i = 1; i < PLAN_ORDER.length; i++) {
      const lower = PLANS[PLAN_ORDER[i - 1]!];
      const higher = PLANS[PLAN_ORDER[i]!];
      for (const f of PLAN_FEATURES) expect(higher.features[f] || !lower.features[f]).toBe(true);
    }
  });

  it('keeps the Free plan on the classic layout only', () => {
    expect(PLANS.free.layouts).toEqual(['classic']);
    expect(PLANS.free.priceMinor).toBe(0);
  });

  it('finds the cheapest plan that includes a feature', () => {
    expect(requiredPlanFor('pos')).toBe('pro');
    expect(requiredPlanFor('prioritySupport')).toBe('premium');
  });

  it('maps legacy and unknown plan ids to a valid plan', () => {
    expect(normalizePlan('business')).toBe('premium');
    expect(normalizePlan('pro')).toBe('pro');
    expect(normalizePlan('gold')).toBe('free');
    expect(normalizePlan(null)).toBe('free');
    expect(normalizePlan(undefined)).toBe('free');
  });
});
