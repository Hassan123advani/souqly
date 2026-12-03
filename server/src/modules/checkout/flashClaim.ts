import type { Types } from 'mongoose';
import { FlashSale } from '../catalog/marketing.models';

export interface FlashLine {
  productId: Types.ObjectId;
  variantId: Types.ObjectId;
  qty: number;
}

export interface FlashClaim {
  saleId: Types.ObjectId;
  productId: Types.ObjectId;
  qty: number;
}

/**
 * Code review H3: claims the flash-sale units of a checkout with a conditional `$inc`
 * (`sold <= quantityLimit - qty`), so parallel checkouts can never sell more than the limit.
 * Lines whose price came from a store deal (no active platform flash item) need no claim.
 * Returns the claims made, or `ok: false` (after releasing what it took) when a limit is hit.
 */
export async function claimFlashUnits(lines: FlashLine[]): Promise<{ ok: true; claims: FlashClaim[] } | { ok: false; productId: Types.ObjectId }> {
  const claims: FlashClaim[] = [];
  const now = new Date();
  for (const l of lines) {
    const sales = await FlashSale.find({ isActive: true, startsAt: { $lte: now }, endsAt: { $gt: now }, 'items.productId': l.productId }).lean();
    // Same pick as the quote: the cheapest matching platform flash item.
    let best: { saleId: Types.ObjectId; flashPrice: number; limit: number } | undefined;
    for (const s of sales) {
      for (const it of s.items) {
        if (String(it.productId) !== String(l.productId)) continue;
        if (it.variantId && String(it.variantId) !== String(l.variantId)) continue;
        if (!best || it.flashPrice < best.flashPrice) best = { saleId: s._id, flashPrice: it.flashPrice, limit: it.quantityLimit };
      }
    }
    if (!best) continue;
    const res = await FlashSale.updateOne(
      { _id: best.saleId, items: { $elemMatch: { productId: l.productId, sold: { $lte: best.limit - l.qty } } } },
      { $inc: { 'items.$.sold': l.qty } },
    );
    if (res.modifiedCount !== 1) {
      await releaseFlashUnits(claims);
      return { ok: false, productId: l.productId };
    }
    claims.push({ saleId: best.saleId, productId: l.productId, qty: l.qty });
  }
  return { ok: true, claims };
}

export async function releaseFlashUnits(claims: FlashClaim[]): Promise<void> {
  for (const c of claims) {
    await FlashSale.updateOne({ _id: c.saleId, items: { $elemMatch: { productId: c.productId, sold: { $gte: c.qty } } } }, { $inc: { 'items.$.sold': -c.qty } });
  }
}
