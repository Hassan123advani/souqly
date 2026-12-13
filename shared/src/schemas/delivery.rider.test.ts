import { describe, expect, it } from 'vitest';
import { codSettleSchema, deliverSchema, deliveryFailSchema, pushSubscriptionSchema, riderLocationSchema, riderSettingsSchema } from './delivery';

describe('riderLocationSchema', () => {
  it('accepts valid coordinates', () => expect(riderLocationSchema.safeParse({ lat: 31.5, lng: 74.3, accuracy: 12 }).success).toBe(true));
  it('rejects out-of-range values and extra fields', () => {
    expect(riderLocationSchema.safeParse({ lat: 91, lng: 0 }).success).toBe(false);
    expect(riderLocationSchema.safeParse({ lat: 0, lng: 181 }).success).toBe(false);
    expect(riderLocationSchema.safeParse({ lat: 0, lng: 0, extra: 1 }).success).toBe(false);
  });
});

describe('deliverSchema', () => {
  it('needs a 4-digit OTP', () => {
    expect(deliverSchema.safeParse({ otp: '1234' }).success).toBe(true);
    expect(deliverSchema.safeParse({ otp: '12345' }).success).toBe(false);
    expect(deliverSchema.safeParse({ otp: 'abcd' }).success).toBe(false);
  });
  it('only allows whole non-negative COD amounts', () => {
    expect(deliverSchema.safeParse({ otp: '1234', codCollected: 150000 }).success).toBe(true);
    expect(deliverSchema.safeParse({ otp: '1234', codCollected: -1 }).success).toBe(false);
  });
});

describe('deliveryFailSchema', () => {
  it('requires a note when the reason is other', () => {
    expect(deliveryFailSchema.safeParse({ reason: 'other' }).success).toBe(false);
    expect(deliveryFailSchema.safeParse({ reason: 'other', note: 'Gate locked' }).success).toBe(true);
    expect(deliveryFailSchema.safeParse({ reason: 'refused' }).success).toBe(true);
  });
});

describe('cash and fee schemas', () => {
  it('codSettleSchema needs a positive amount', () => {
    expect(codSettleSchema.safeParse({ amount: 0 }).success).toBe(false);
    expect(codSettleSchema.safeParse({ amount: 5000 }).success).toBe(true);
  });
  it('riderSettingsSchema caps the fee', () => {
    expect(riderSettingsSchema.safeParse({ riderFee: 10_000_00 }).success).toBe(true);
    expect(riderSettingsSchema.safeParse({ riderFee: 10_000_01 }).success).toBe(false);
  });
});

describe('pushSubscriptionSchema', () => {
  const keys = { p256dh: 'p'.repeat(20), auth: 'a'.repeat(12) };
  it('accepts https endpoints only', () => {
    expect(pushSubscriptionSchema.safeParse({ endpoint: 'https://push.example.com/abc', keys }).success).toBe(true);
    expect(pushSubscriptionSchema.safeParse({ endpoint: 'http://push.example.com/abc', keys }).success).toBe(false);
  });
});
