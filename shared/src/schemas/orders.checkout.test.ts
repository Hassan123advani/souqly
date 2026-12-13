import { describe, expect, it } from 'vitest';
import {
  checkoutNumberParamsSchema,
  checkoutSchema,
  orderCancelSchema,
  orderNumberParamsSchema,
  sellerOrderStatusSchema,
} from './orders';

const oid = '64b7f0c2a1b2c3d4e5f60718';
const base = { addressId: oid, paymentMethod: 'cod', idempotencyKey: 'chk_12345678' };

describe('checkoutSchema', () => {
  it('accepts a minimal COD checkout', () => expect(checkoutSchema.safeParse(base).success).toBe(true));
  it('requires a safe idempotency key', () => {
    expect(checkoutSchema.safeParse({ ...base, idempotencyKey: 'short' }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, idempotencyKey: 'has spaces here' }).success).toBe(false);
  });
  it('never accepts totals from the browser (strict)', () => {
    expect(checkoutSchema.safeParse({ ...base, total: 1 }).success).toBe(false);
  });
  it('validates the affiliate code and coins', () => {
    expect(checkoutSchema.safeParse({ ...base, aff: 'ABCD1234' }).success).toBe(true);
    expect(checkoutSchema.safeParse({ ...base, aff: 'a!' }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, coins: -5 }).success).toBe(false);
  });
});

describe('order and checkout numbers', () => {
  it('matches SQ-yymmdd-XXXXX', () => {
    expect(orderNumberParamsSchema.safeParse({ number: 'SQ-260105-AB12C' }).success).toBe(true);
    expect(orderNumberParamsSchema.safeParse({ number: 'SQ-260105-AB12C-S' }).success).toBe(true);
    expect(checkoutNumberParamsSchema.safeParse({ number: 'SQ-260105-AB12C-S' }).success).toBe(false);
    expect(orderNumberParamsSchema.safeParse({ number: 'ORDER-1' }).success).toBe(false);
  });
});

describe('orderCancelSchema', () => {
  it('needs a reason of 3+ characters', () => {
    expect(orderCancelSchema.safeParse({ reason: 'no' }).success).toBe(false);
    expect(orderCancelSchema.safeParse({ reason: 'Changed my mind' }).success).toBe(true);
  });
});

describe('sellerOrderStatusSchema', () => {
  it('requires a reason to cancel', () => {
    expect(sellerOrderStatusSchema.safeParse({ to: 'cancelled' }).success).toBe(false);
    expect(sellerOrderStatusSchema.safeParse({ to: 'cancelled', reason: 'Out of stock' }).success).toBe(true);
  });
  it('lets sellers move to confirmed, packed and shipped only', () => {
    expect(sellerOrderStatusSchema.safeParse({ to: 'shipped', tracking: { courier: 'TCS', trackingNumber: 'T123456' } }).success).toBe(true);
    expect(sellerOrderStatusSchema.safeParse({ to: 'delivered' }).success).toBe(false);
  });
});
