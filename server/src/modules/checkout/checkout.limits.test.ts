import { beforeAll, describe, expect, it } from 'vitest';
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
    expect(won.length).toBeLessThanOrEqual(1);
    for (const r of results.filter((x) => x.status !== 201)) expect(r.status).toBeGreaterThanOrEqual(400);
    expect(await VoucherUsage.countDocuments({ userId: b.user._id })).toBe(won.length);
    expect((await Voucher.findOne({ code: 'ONCEONLY' }).lean())!.usedCount).toBe(won.length);
  });
});
