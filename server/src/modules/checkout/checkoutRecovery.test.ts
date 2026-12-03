import { describe, expect, it } from 'vitest';
import { Product } from '../catalog/product.model';
import { api, key, makeBuyer, makeItem, makeSeller } from '../orders/orderTestFixtures';
import { reserveAll } from '../orders/stock';
import { Voucher } from '../vouchers/voucher.model';
import { Checkout } from './checkout.model';
import { sweepStaleCheckouts } from './checkoutRecovery';

const day = 86_400_000;

async function crashedCheckout(userId: unknown, progress: object, ageMs: number) {
  const c = await Checkout.create({
    userId, number: `SQ-CRASH-${Math.random().toString(36).slice(2, 7).toUpperCase()}`, idempotencyKey: key(), state: 'processing',
    addressSnapshot: {}, paymentMethod: 'cod', paymentStatus: 'pending', totals: {}, vouchers: { store: [] }, progress,
  });
  await Checkout.collection.updateOne({ _id: c._id }, { $set: { createdAt: new Date(Date.now() - ageMs) } });
  return c;
}

describe('checkout crash recovery (code review M1)', () => {
  it('rolls back stock and voucher uses of a stale processing checkout with no orders, and frees the key', async () => {
    const b = await makeBuyer();
    const s = await makeSeller('Recovery Store');
    const item = await makeItem(s.store._id, 100_000, 5);
    const v = await Voucher.create({ code: 'RECOV', scope: 'platform', storeId: null, type: 'fixed', value: 1000, startsAt: new Date(Date.now() - day), endsAt: new Date(Date.now() + day), usageLimit: 10, usedCount: 1 });
    const line = { productId: item.productId as never, variantId: item.variantId as never, storeId: s.store._id, qty: 2 };
    expect((await reserveAll([line])).ok).toBe(true);
    expect((await Product.findById(item.productId).lean())!.variants[0]!.stock).toBe(3);

    const fresh = await crashedCheckout(b.user._id, { vouchers: [v._id], stock: [line], flash: [], coins: 0 }, 30_000);
    const stale = await crashedCheckout(b.user._id, { vouchers: [v._id], stock: [line], flash: [], coins: 0 }, 5 * 60_000);

    const res = await sweepStaleCheckouts();
    expect(res.rolledBack).toBe(1);
    expect((await Product.findById(item.productId).lean())!.variants[0]!.stock).toBe(5);
    expect((await Voucher.findById(v._id).lean())!.usedCount).toBe(0);
    expect(await Checkout.exists({ _id: stale._id })).toBeNull();
    expect(await Checkout.exists({ _id: fresh._id })).toBeTruthy(); // a request still in flight is left alone
    expect((await sweepStaleCheckouts()).rolledBack).toBe(0); // idempotent
  });

  it('completes a stale checkout whose orders already exist instead of rolling it back', async () => {
    const b = await makeBuyer();
    const s = await makeSeller('Recovery Store 2');
    const item = await makeItem(s.store._id, 100_000, 5);
    await b.agent.post(api('/cart/items')).send({ productId: item.productId, variantId: item.variantId, qty: 1 });
    const ok = await b.agent.post(api('/checkout')).send({ addressId: b.addressId, paymentMethod: 'cod', idempotencyKey: key() });
    expect(ok.status).toBe(201);
    const co = await Checkout.findOne({ number: ok.body.data.number });
    await Checkout.collection.updateOne({ _id: co!._id }, { $set: { state: 'processing', orderIds: [], createdAt: new Date(Date.now() - 10 * 60_000) } });
    const res = await sweepStaleCheckouts();
    expect(res.completed).toBe(1);
    const after = await Checkout.findById(co!._id).lean();
    expect(after!.state).toBe('completed');
    expect(after!.orderIds).toHaveLength(1);
    expect((await Product.findById(item.productId).lean())!.variants[0]!.stock).toBe(4); // stock stays sold
  });
});
