import { beforeAll, describe, expect, it } from 'vitest';
import { FlashSale } from '../catalog/marketing.models';
import { CommissionRule } from '../commission/commission.model';
import { api, key, makeBuyer, makeItem, makeSeller } from '../orders/orderTestFixtures';
import { Voucher, VoucherUsage } from '../vouchers/voucher.model';

const day = 86_400_000;

beforeAll(async () => {
  await CommissionRule.create({ scope: 'global', bps: 1000 });
  await Voucher.create({ code: 'ONCEONLY', scope: 'platform', storeId: null, type: 'fixed', value: 5_000, minSpend: 0, startsAt: new Date(Date.now() - day), endsAt: new Date(Date.now() + 30 * day), perUserLimit: 1 });
});

describe('voucher per-user limit (code review H2)', () => {
  it('parallel checkouts cannot redeem a perUserLimit=1 voucher twice', async () => {
    const b = await makeBuyer();
    const s = await makeSeller('Limit Store');
    const item = await makeItem(s.store._id, 100_000, 10);
    await b.agent.post(api('/cart/items')).send({ productId: item.productId, variantId: item.variantId, qty: 1 });
    expect((await b.agent.post(api('/cart/vouchers')).send({ code: 'ONCEONLY' })).status).toBe(200);

    const body = () => ({ addressId: b.addressId, paymentMethod: 'cod', idempotencyKey: key() });
    const results = await Promise.all([1, 2, 3].map(() => b.agent.post(api('/checkout')).send(body())));
    const won = results.filter((r) => r.status === 201);
    for (const r of results.filter((x) => x.status !== 201)) expect(r.status).toBeGreaterThanOrEqual(400);
    // A checkout that raced a transient claim may be placed without the voucher, but the voucher is redeemed at most once.
    const redeemed = await VoucherUsage.countDocuments({ userId: b.user._id });
    expect(redeemed).toBeLessThanOrEqual(1);
    expect((await Voucher.findOne({ code: 'ONCEONLY' }).lean())!.usedCount).toBe(redeemed);
    const withVoucher = won.filter((r) => r.body.data.orders.some((o: { discounts: { platform: number } }) => o.discounts.platform > 0));
    expect(withVoucher.length).toBe(redeemed);
  });
});

describe('voucher release on cancel (code review L7)', () => {
  it('cancelling the whole checkout gives the voucher redemption back', async () => {
    const b = await makeBuyer();
    const s = await makeSeller('Cancel Voucher Store');
    const item = await makeItem(s.store._id, 100_000, 10);
    await b.agent.post(api('/cart/items')).send({ productId: item.productId, variantId: item.variantId, qty: 1 });
    expect((await b.agent.post(api('/cart/vouchers')).send({ code: 'ONCEONLY' })).status).toBe(200);
    const placed = await b.agent.post(api('/checkout')).send({ addressId: b.addressId, paymentMethod: 'cod', idempotencyKey: key() });
    expect(placed.status).toBe(201);
    const before = (await Voucher.findOne({ code: 'ONCEONLY' }).lean())!.usedCount;
    expect(await VoucherUsage.countDocuments({ userId: b.user._id })).toBe(1);
    const cancel = await b.agent.post(api(`/orders/${placed.body.data.orders[0].number}/cancel`)).send({ reason: 'changed my mind' });
    expect(cancel.status).toBe(200);
    expect(await VoucherUsage.countDocuments({ userId: b.user._id })).toBe(0);
    expect((await Voucher.findOne({ code: 'ONCEONLY' }).lean())!.usedCount).toBe(before - 1);
  });
});

describe('flash-sale quantityLimit (code review H3)', () => {
  it('the quote prices only the remaining flash units at the flash price', async () => {
    const b = await makeBuyer();
    const s = await makeSeller('Flash Quote Store');
    const item = await makeItem(s.store._id, 100_000, 20);
    await FlashSale.create({ title: 'Q', startsAt: new Date(Date.now() - 1000), endsAt: new Date(Date.now() + day), items: [{ productId: item.productId, flashPrice: 60_000, quantityLimit: 3, sold: 1 }] });
    await b.agent.post(api('/cart/items')).send({ productId: item.productId, variantId: item.variantId, qty: 5 });
    const cart = (await b.agent.get(api('/cart'))).body.data;
    // 2 units left at 600.00, the other 3 at the regular 1000.00.
    expect(cart.groups[0].items[0].lineTotal).toBe(2 * 60_000 + 3 * 100_000);
  });

  it('parallel checkouts never sell more flash units than the limit', async () => {
    const s = await makeSeller('Flash Limit Store');
    const item = await makeItem(s.store._id, 100_000, 20);
    const sale = await FlashSale.create({ title: 'L', startsAt: new Date(Date.now() - 1000), endsAt: new Date(Date.now() + day), items: [{ productId: item.productId, flashPrice: 60_000, quantityLimit: 3 }] });
    const buyers = await Promise.all([1, 2, 3, 4, 5].map(() => makeBuyer()));
    for (const b of buyers) await b.agent.post(api('/cart/items')).send({ productId: item.productId, variantId: item.variantId, qty: 1 });
    // Each buyer's cart quotes the flash price; only 3 can claim it.
    const results = await Promise.all(buyers.map((b) => b.agent.post(api('/checkout')).send({ addressId: b.addressId, paymentMethod: 'cod', idempotencyKey: key() })));
    const won = results.filter((r) => r.status === 201).length;
    const flashWins = results.filter((r) => r.status === 201 && r.body.data.orders[0].items[0].price === 60_000).length;
    const after = (await FlashSale.findById(sale._id).lean())!.items[0]!;
    expect(after.sold).toBeLessThanOrEqual(3);
    expect(after.sold).toBe(flashWins);
    expect(flashWins).toBeLessThanOrEqual(3);
    expect(won).toBe(flashWins + results.filter((r) => r.status === 201 && r.body.data.orders[0].items[0].price !== 60_000).length);
    for (const r of results.filter((x) => x.status !== 201)) expect(r.body.error.code).toBe('FLASH_SOLD_OUT');
  });
});
