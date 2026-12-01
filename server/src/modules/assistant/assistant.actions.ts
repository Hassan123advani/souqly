import { PERMISSIONS, type AssistantAction, type AssistantActionInput, type AssistantActionResult, type AssistantScope, type Permission } from '@souqly/shared';
import type { Request } from 'express';
import { Types } from 'mongoose';
import { AppError, forbidden } from '../../lib/AppError';
import { approveProduct } from '../admin/products.routes';
import { Product } from '../catalog/product.model';
import { Order, type OrderLean } from '../orders/order.model';
import { cancelBuyerOrder, reorder } from '../orders/orders.service';
import { bulkStatus } from '../orders/sellerOrders.service';
import { Store } from '../stores/store.model';
import { reviewStore } from '../stores/storeReview.service';
import { rs, tr, type Lang } from './assistant.i18n';

/**
 * "Automatic" work the assistant can do. Two halves:
 *  - propose*: build an action card (never changes anything);
 *  - executeAction: runs only when the user taps Confirm, through the SAME service functions as the normal
 *    API, which re-check ownership; this file additionally checks the permission the matching route needs.
 */
export const BUYER_CANCELLABLE = ['pending_payment', 'placed', 'confirmed'];
const MAX_BULK = 50;

const itemsText = (o: Pick<OrderLean, 'items'>) => {
  const first = o.items.slice(0, 2).map((i) => `${i.title} ×${i.qty}`).join(', ');
  return o.items.length > 2 ? `${first} +${o.items.length - 2}` : first;
};

export function proposeCancel(lang: Lang, o: Pick<OrderLean, 'number' | 'items' | 'total'>): AssistantAction {
  return {
    key: `cancel:${o.number}`,
    title: tr(lang, 'actCancelTitle', { number: o.number }),
    detail: tr(lang, 'actCancelDetail', { items: itemsText(o), total: rs(o.total) }),
    danger: true,
    input: { type: 'cancel_order', number: o.number },
  };
}

export function proposeReorder(lang: Lang, o: Pick<OrderLean, 'number' | 'items' | 'total'>): AssistantAction {
  return { key: `reorder:${o.number}`, title: tr(lang, 'actReorderTitle', { number: o.number }), detail: itemsText(o), input: { type: 'reorder', number: o.number } };
}

/** Seller: orders of THIS store in `status`, newest first (capped). */
export async function storeOrdersIn(storeId: Types.ObjectId, status: 'placed' | 'confirmed') {
  return Order.find({ storeId, status }).sort({ createdAt: -1 }).limit(MAX_BULK).select('number items total').lean<OrderLean[]>();
}

export function proposeBulk(lang: Lang, kind: 'confirm' | 'pack', orders: Pick<OrderLean, '_id' | 'number'>[]): AssistantAction {
  const shown = orders.slice(0, 4).map((o) => o.number).join(', ');
  return {
    key: `${kind}:${orders.map((o) => String(o._id)).join(',').slice(0, 60)}`,
    title: tr(lang, kind === 'confirm' ? 'actConfirmTitle' : 'actPackTitle', { count: orders.length }),
    detail: orders.length > 4 ? `${shown} +${orders.length - 4}` : shown,
    input: { type: kind === 'confirm' ? 'confirm_orders' : 'pack_orders', ids: orders.map((o) => String(o._id)) },
  };
}

/** Admin: pending stores/products with approve cards (oldest first, the ones waiting longest). */
export async function pendingReviews(lang: Lang, req: Request) {
  const perms = req.user?.permissions ?? [];
  const [stores, products] = await Promise.all([
    perms.includes(PERMISSIONS.ADMIN_STORES_MANAGE) ? Store.find({ status: 'pending' }).sort({ createdAt: 1 }).limit(5).select('name address.city').lean() : [],
    perms.includes(PERMISSIONS.ADMIN_PRODUCTS_MODERATE)
      ? Product.find({ status: 'pending_review', deletedAt: { $exists: false } }).sort({ updatedAt: 1 }).limit(5).select('title priceMin storeId').lean()
      : [],
  ]);
  const storeNames = new Map((await Store.find({ _id: { $in: products.map((p) => p.storeId) } }).select('name').lean()).map((s) => [String(s._id), s.name]));
  const actions: AssistantAction[] = [
    ...stores.map((s) => ({
      key: `store:${String(s._id)}`,
      title: tr(lang, 'actApproveStoreTitle', { name: s.name }),
      detail: `${s.address?.city ?? ''} · /admin/stores/${String(s._id)}`,
      input: { type: 'approve_store' as const, id: String(s._id) },
    })),
    ...products.map((p) => ({
      key: `product:${String(p._id)}`,
      title: tr(lang, 'actApproveProductTitle', { name: p.title.slice(0, 60) }),
      detail: `${rs(p.priceMin)} · ${storeNames.get(String(p.storeId)) ?? ''}`,
      input: { type: 'approve_product' as const, id: String(p._id) },
    })),
  ];
  return { stores, products, actions };
}

// ---------------------------------------------------------------------------------------------
// Execute (after Confirm)
// ---------------------------------------------------------------------------------------------

const SCOPE_OF: Record<AssistantActionInput['type'], AssistantScope> = {
  cancel_order: 'buyer',
  reorder: 'buyer',
  confirm_orders: 'seller',
  pack_orders: 'seller',
  approve_store: 'admin',
  approve_product: 'admin',
};

function need(req: Request, perm: Permission) {
  const granted = perm.startsWith('store.') ? req.storePermissions : req.user?.permissions;
  if (!granted?.includes(perm)) throw forbidden();
}

export async function executeAction(req: Request, scope: AssistantScope, input: AssistantActionInput, lang: Lang): Promise<AssistantActionResult> {
  if (SCOPE_OF[input.type] !== scope) throw new AppError(400, 'WRONG_SCOPE', 'This action is not available here.');
  switch (input.type) {
    case 'cancel_order': {
      await cancelBuyerOrder(req, input.number, 'Cancelled via Souqly Assistant');
      return { ok: true, message: tr(lang, 'doneCancel', { number: input.number }), link: { label: input.number, href: `/account/orders/${encodeURIComponent(input.number)}` } };
    }
    case 'reorder': {
      await reorder(req.user!.id, input.number);
      return { ok: true, message: tr(lang, 'doneReorder'), link: { label: 'Cart', href: '/cart' } };
    }
    case 'confirm_orders':
    case 'pack_orders': {
      need(req, PERMISSIONS.STORE_ORDERS_MANAGE);
      const r = await bulkStatus(req, { ids: input.ids, to: input.type === 'confirm_orders' ? 'confirmed' : 'packed' });
      return { ok: r.updated > 0, message: tr(lang, 'doneBulk', { updated: r.updated, total: r.results.length }), link: { label: 'Orders', href: '/seller/orders' } };
    }
    case 'approve_store': {
      need(req, PERMISSIONS.ADMIN_STORES_MANAGE);
      const s = await Store.findById(input.id).select('name').lean();
      await reviewStore(input.id, 'approved', { req });
      return { ok: true, message: tr(lang, 'doneApprove', { name: s?.name ?? '' }), link: { label: s?.name ?? 'Store', href: `/admin/stores/${input.id}` } };
    }
    case 'approve_product': {
      need(req, PERMISSIONS.ADMIN_PRODUCTS_MODERATE);
      const p = await Product.findById(input.id).select('title').lean();
      await approveProduct(req, input.id);
      return { ok: true, message: tr(lang, 'doneApprove', { name: p?.title ?? '' }), link: { label: 'Products', href: '/admin/products' } };
    }
  }
}
