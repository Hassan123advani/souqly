import { describe, expect, it } from 'vitest';
import { returnRefundAmount } from './return.service';

// 3 items of Rs 1,000 (subtotal 300,000 paisa), shipping 15,000, promo 10,000 + store 20,000 + platform 30,000 + coins 40,000.
// The buyer paid 300,000 + 15,000 - 100,000 = 215,000.
const order = { subtotal: 300_000, total: 215_000, discounts: { promo: 10_000, store: 20_000, platform: 30_000, shipping: 0, coins: 40_000 } };

describe('returnRefundAmount (code review H1)', () => {
  it('partial return refunds the discounted share, never the list price', () => {
    // net = 300,000 - 100,000 = 200,000; one third of the items → 66,666 (not 100,000).
    expect(returnRefundAmount(order, 100_000, false)).toBe(66_666);
  });
  it('partial returns of every item never add up to more than what the buyer paid', () => {
    const sum = [100_000, 100_000, 100_000].reduce((s, v) => s + returnRefundAmount(order, v, false), 0);
    expect(sum).toBeLessThanOrEqual(order.total);
  });
  it('full return refunds exactly what was paid (shipping + rounding remainder included)', () => {
    expect(returnRefundAmount(order, 300_000, true)).toBe(215_000);
  });
  it('an order without discounts refunds the item value and no shipping on partial', () => {
    const plain = { subtotal: 200_000, total: 215_000, discounts: { store: 0, platform: 0, shipping: 0 } };
    expect(returnRefundAmount(plain, 50_000, false)).toBe(50_000);
  });
});
