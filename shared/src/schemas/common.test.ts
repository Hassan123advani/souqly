import { describe, expect, it } from 'vitest';
import { addressSchema, cursorQuerySchema, emptyBodySchema, moneyMinorSchema, objectIdSchema } from './common';

describe('objectIdSchema', () => {
  it('accepts 24-char hex ids', () => expect(objectIdSchema.safeParse('64b7f0c2a1b2c3d4e5f60718').success).toBe(true));
  it('rejects wrong length or characters', () => {
    expect(objectIdSchema.safeParse('abc').success).toBe(false);
    expect(objectIdSchema.safeParse('zzzzzzzzzzzzzzzzzzzzzzzz').success).toBe(false);
  });
});

describe('cursorQuerySchema', () => {
  it('defaults the limit to 24', () => expect(cursorQuerySchema.parse({}).limit).toBe(24));
  it('coerces string limits from the query string', () => expect(cursorQuerySchema.parse({ limit: '50' }).limit).toBe(50));
  it('rejects limits outside 1..100', () => {
    expect(cursorQuerySchema.safeParse({ limit: 0 }).success).toBe(false);
    expect(cursorQuerySchema.safeParse({ limit: 101 }).success).toBe(false);
  });
});

describe('moneyMinorSchema', () => {
  it('accepts whole non-negative amounts', () => expect(moneyMinorSchema.safeParse(229900).success).toBe(true));
  it('rejects fractions and negatives', () => {
    expect(moneyMinorSchema.safeParse(10.5).success).toBe(false);
    expect(moneyMinorSchema.safeParse(-1).success).toBe(false);
  });
});

describe('addressSchema', () => {
  const valid = { fullName: 'Ali Khan', phone: '+923001234567', city: 'Lahore', line1: 'House 12, Street 4' };
  it('applies defaults', () => {
    const out = addressSchema.parse(valid);
    expect(out).toMatchObject({ label: 'Home', country: 'PK', isDefault: false });
  });
  it('rejects an out-of-range location', () => {
    expect(addressSchema.safeParse({ ...valid, location: { lat: 91, lng: 0 } }).success).toBe(false);
  });
});

describe('emptyBodySchema', () => {
  it('accepts {} and rejects extra fields', () => {
    expect(emptyBodySchema.safeParse({}).success).toBe(true);
    expect(emptyBodySchema.safeParse({ role: 'admin' }).success).toBe(false);
  });
});
