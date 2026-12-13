import { describe, expect, it } from 'vitest';
import { commissionSplit, PLATFORM_COMMISSION_BPS, SHIPPING_RATE_CAP_MINOR } from './billing';

describe('commissionSplit', () => {
  it('charges the flat platform commission on the product base', () => {
    const r = commissionSplit(100_000);
    expect(r).toEqual({ base: 100_000, bps: PLATFORM_COMMISSION_BPS, commission: 15_000, sellerNet: 85_000 });
  });

  it('keeps normal shipping out of the commission base but pays it to the seller', () => {
    const r = commissionSplit(100_000, 20_000);
    expect(r.base).toBe(100_000);
    expect(r.commission).toBe(15_000);
    expect(r.sellerNet).toBe(105_000);
  });

  it('adds only the shipping above the cap to the commission base', () => {
    const r = commissionSplit(100_000, SHIPPING_RATE_CAP_MINOR + 50_000);
    expect(r.base).toBe(150_000);
    expect(r.commission).toBe(22_500);
  });

  it('never charges a negative base and drops fractions', () => {
    expect(commissionSplit(-500).base).toBe(0);
    expect(commissionSplit(-500).commission).toBe(0);
    expect(commissionSplit(999.9).base).toBe(999);
  });

  it('rounds the commission half-up', () => {
    expect(commissionSplit(10).commission).toBe(2); // 1.5 -> 2
    expect(commissionSplit(3).commission).toBe(0); // 0.45 -> 0
  });
});
