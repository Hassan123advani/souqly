import { describe, expect, it } from 'vitest';
import {
  CART_MAX_ITEMS,
  CART_MAX_QTY,
  cartAddItemSchema,
  cartMergeSchema,
  cartSelectStoreSchema,
  cartUpdateItemSchema,
  cartVoucherSchema,
} from './orders';

const oid = '64b7f0c2a1b2c3d4e5f60718';
const oid2 = '64b7f0c2a1b2c3d4e5f60719';

describe('cartAddItemSchema', () => {
  it('defaults qty to 1', () => expect(cartAddItemSchema.parse({ productId: oid, variantId: oid2 }).qty).toBe(1));
  it('rejects qty outside 1..CART_MAX_QTY', () => {
    expect(cartAddItemSchema.safeParse({ productId: oid, variantId: oid2, qty: 0 }).success).toBe(false);
    expect(cartAddItemSchema.safeParse({ productId: oid, variantId: oid2, qty: CART_MAX_QTY + 1 }).success).toBe(false);
  });
  it('rejects unknown fields (strict) and bad ids', () => {
    expect(cartAddItemSchema.safeParse({ productId: oid, variantId: oid2, price: 1 }).success).toBe(false);
    expect(cartAddItemSchema.safeParse({ productId: 'nope', variantId: oid2 }).success).toBe(false);
  });
});

describe('cartUpdateItemSchema', () => {
  it('needs at least one field', () => expect(cartUpdateItemSchema.safeParse({}).success).toBe(false));
  it('accepts a single field', () => {
    expect(cartUpdateItemSchema.safeParse({ qty: 3 }).success).toBe(true);
    expect(cartUpdateItemSchema.safeParse({ selected: false }).success).toBe(true);
    expect(cartUpdateItemSchema.safeParse({ savedForLater: true }).success).toBe(true);
  });
});

describe('cartMergeSchema', () => {
  const line = { productId: oid, variantId: oid2, qty: 1 };
  it('accepts up to CART_MAX_ITEMS lines', () => {
    expect(cartMergeSchema.safeParse({ items: Array(CART_MAX_ITEMS).fill(line) }).success).toBe(true);
    expect(cartMergeSchema.safeParse({ items: Array(CART_MAX_ITEMS + 1).fill(line) }).success).toBe(false);
  });
});

describe('cartSelectStoreSchema', () => {
  it('requires a store id and a boolean', () => {
    expect(cartSelectStoreSchema.safeParse({ storeId: oid, selected: true }).success).toBe(true);
    expect(cartSelectStoreSchema.safeParse({ storeId: oid }).success).toBe(false);
  });
});

describe('voucher codes', () => {
  it('trims and uppercases', () => expect(cartVoucherSchema.parse({ code: '  eid-25 ' }).code).toBe('EID-25'));
  it('rejects short codes and symbols', () => {
    expect(cartVoucherSchema.safeParse({ code: 'ab' }).success).toBe(false);
    expect(cartVoucherSchema.safeParse({ code: 'eid 25!' }).success).toBe(false);
  });
});
