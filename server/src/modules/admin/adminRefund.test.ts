import { describe, expect, it } from 'vitest';
import { api, signupAgent } from '../../test/helpers';
import { deliver, placeOrder } from '../loyalty/socialTestFixtures';
import { makeBuyer, makeItem, makeSeller } from '../orders/orderTestFixtures';
import { Order } from '../orders/order.model';
import { ReturnRequest } from '../returns/return.model';
import { User } from '../users/user.model';

describe('admin goodwill refund cap (code review L2)', () => {
  it('unpaid orders cannot be refunded and refunds already paid through returns count against the cap', async () => {
    const seller = await makeSeller('Admin Refund Store');
    const item = await makeItem(seller.store._id, 100_000, 20);
    const buyer = await makeBuyer();
    const placed = await placeOrder(buyer, [{ productId: item.productId, variantId: item.variantId, qty: 1 }]);
    const id = placed.orders[0]!.id;
    const a = await signupAgent({ name: 'Admin' });
    await User.updateOne({ email: a.email }, { $set: { platformRole: 'ADMIN' } });

    // COD order that is still unpaid.
    await Order.updateOne({ _id: id }, { $set: { 'payment.status': 'pending' } });
    expect((await a.agent.post(api(`/admin/orders/${id}/refund`)).send({ amount: 1_000, reason: 'goodwill gesture' })).body.error.code).toBe('ORDER_NOT_PAID');

    await deliver(id);
    await Order.updateOne({ _id: id }, { $set: { 'payment.status': 'paid' } });
    const order = (await Order.findById(id).lean())!;
    await ReturnRequest.collection.insertOne({
      orderId: order._id,
      storeId: order.storeId,
      buyerId: order.buyerId,
      status: 'refunded',
      refund: { method: 'wallet', amount: order.total - 1_000 },
    });
    const over = await a.agent.post(api(`/admin/orders/${id}/refund`)).send({ amount: 5_000, reason: 'goodwill gesture' });
    expect(over.status).toBe(409);
    expect(over.body.error.code).toBe('REFUND_EXCEEDS_TOTAL');
    expect((await a.agent.post(api(`/admin/orders/${id}/refund`)).send({ amount: 1_000, reason: 'goodwill gesture' })).status).toBe(200);
  });
});
