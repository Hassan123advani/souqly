import { describe, expect, it } from 'vitest';
import { MAX_RETURN_PHOTOS, createReturnSchema, returnEscalateSchema, returnListQuerySchema, returnRejectSchema, riderDeliveryListQuerySchema } from './delivery';

const oid = '64b7f0c2a1b2c3d4e5f60718';
const item = { variantId: oid, qty: 1 };

describe('createReturnSchema', () => {
  it('applies defaults for description and photos', () => {
    const out = createReturnSchema.parse({ items: [item], reason: 'damaged' });
    expect(out).toMatchObject({ description: '', photos: [] });
  });
  it('needs at least one item and a known reason', () => {
    expect(createReturnSchema.safeParse({ items: [], reason: 'damaged' }).success).toBe(false);
    expect(createReturnSchema.safeParse({ items: [item], reason: 'bored' }).success).toBe(false);
  });
  it('limits the number of photos', () => {
    const photos = Array(MAX_RETURN_PHOTOS + 1).fill('p.jpg');
    expect(createReturnSchema.safeParse({ items: [item], reason: 'damaged', photos }).success).toBe(false);
  });
});

describe('return actions', () => {
  it('rejection needs a note of 3+ characters', () => {
    expect(returnRejectSchema.safeParse({ note: 'no' }).success).toBe(false);
    expect(returnRejectSchema.safeParse({ note: 'Used item' }).success).toBe(true);
  });
  it('escalation needs a message of 5+ characters', () => {
    expect(returnEscalateSchema.safeParse({ message: 'help' }).success).toBe(false);
    expect(returnEscalateSchema.safeParse({ message: 'Seller is not replying' }).success).toBe(true);
  });
});

describe('list queries', () => {
  it('rider deliveries default to today', () => expect(riderDeliveryListQuerySchema.parse({}).date).toBe('today'));
  it('returns list filters by a known status', () => {
    expect(returnListQuerySchema.safeParse({ status: 'refunded' }).success).toBe(true);
    expect(returnListQuerySchema.safeParse({ status: 'nope' }).success).toBe(false);
  });
});
