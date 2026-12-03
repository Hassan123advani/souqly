import { logger } from '../../lib/logger';
import { changeCoins } from '../loyalty/coins.service';
import { Order } from '../orders/order.model';
import { releaseAll } from '../orders/stock';
import { releaseUserVoucherUses, releaseVoucherUse } from '../vouchers/voucher.service';
import { Checkout } from './checkout.model';
import { releaseFlashUnits } from './flashClaim';

/** A checkout still `processing` after this long belongs to a crashed request. */
export const STALE_CHECKOUT_MS = 2 * 60_000;

/**
 * Code review M1: recovers checkouts whose request died mid-way (the idempotency key would stay stuck in
 * `processing` and stock / coins / voucher uses / flash units would leak).
 * - Orders exist -> the checkout is completed.
 * - No orders -> everything the attempt reserved (recorded in `progress`) is released and the key freed.
 * Idempotent; a conditional state change makes sure only one runner handles a checkout.
 */
export async function sweepStaleCheckouts(now = new Date()): Promise<{ completed: number; rolledBack: number }> {
  const stale = await Checkout.find({ state: 'processing', createdAt: { $lt: new Date(now.getTime() - STALE_CHECKOUT_MS) } })
    .limit(100)
    .lean();
  let completed = 0;
  let rolledBack = 0;
  for (const c of stale) {
    try {
      const orders = await Order.find({ checkoutId: c._id }).select('_id').lean();
      if (orders.length > 0) {
        const res = await Checkout.updateOne({ _id: c._id, state: 'processing' }, { $set: { state: 'completed', orderIds: orders.map((o) => o._id) } });
        if (res.modifiedCount === 1) completed++;
        continue;
      }
      const claim = await Checkout.updateOne({ _id: c._id, state: 'processing' }, { $set: { state: 'failed' } });
      if (claim.modifiedCount !== 1) continue;
      const p = c.progress;
      if (p?.stock?.length) await releaseAll(p.stock);
      if (p?.flash?.length) await releaseFlashUnits(p.flash);
      for (const v of p?.vouchers ?? []) await releaseVoucherUse(v);
      await releaseUserVoucherUses(c._id);
      if (p?.coins && p.coins > 0) await changeCoins({ userId: c.userId, amount: p.coins, reason: 'redeem_refund', ref: `checkout:${String(c._id)}:refund` });
      await Checkout.deleteOne({ _id: c._id }); // frees the idempotency key
      rolledBack++;
    } catch (err) {
      logger.error({ err, checkout: String(c._id) }, 'Checkout recovery failed');
    }
  }
  return { completed, rolledBack };
}
