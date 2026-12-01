import {
  buyerOrderListQuerySchema,
  productListQuerySchema,
  sellerOrderListQuerySchema,
  ORDER_STATUSES,
  PERMISSIONS,
  type Permission,
  type AssistantAction,
  type AssistantLink,
  type AssistantProduct,
  type AssistantScope,
} from '@souqly/shared';
import type { Request } from 'express';
import { Types } from 'mongoose';
import { escapeRegex } from '../../lib/text';
import { getTopCategories } from '../catalog/catalog.service';
import { Product } from '../catalog/product.model';
import { listProducts } from '../catalog/product.service';
import { listInventory } from '../inventory/inventory.service';
import { Order, type OrderLean } from '../orders/order.model';
import { getBuyerOrder, listBuyerOrders } from '../orders/orders.service';
import { listStoreOrders } from '../orders/sellerOrders.service';
import { Report } from '../reports/report.model';
import { getDashboard } from '../seller/dashboard.service';
import { Store } from '../stores/store.model';
import { Ticket } from '../support/ticket.model';
import { BUYER_CANCELLABLE, pendingReviews, proposeBulk, proposeCancel, proposeReorder, storeOrdersIn } from './assistant.actions';
import type { Lang } from './assistant.i18n';
import { AssistantGap, AssistantKnowledge } from './assistant.model';
import type { GeminiFunction } from './gemini.client';

/**
 * Tools the model may call. Every tool runs with the CALLER's identity from the request (req.user /
 * req.store), never with ids the model makes up, so the assistant can only see what the user could
 * already see in the app. Results are compact JSON; links and product cards are collected for the UI.
 */
export type ToolContext = {
  req: Request;
  scope: AssistantScope;
  links: AssistantLink[];
  products: AssistantProduct[];
  /** Proposed actions (cards with a Confirm button). Nothing is executed by a tool. */
  actions: AssistantAction[];
  lang: Lang;
};
/** `perm`: the same permission the matching app page/API requires (store.* checked against req.storePermissions). */
type Tool = { decl: GeminiFunction; scopes: AssistantScope[]; needsUser?: boolean; perm?: Permission; run: (args: Record<string, unknown>, ctx: ToolContext) => Promise<unknown> };

const pkr = (minor: number) => Math.round(minor) / 100;
const str = (v: unknown, max = 100) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() && Number.isFinite(Number(v)) ? Number(v) : undefined);
const addLink = (ctx: ToolContext, label: string, href: string) => {
  if (ctx.links.length < 6 && !ctx.links.some((l) => l.href === href)) ctx.links.push({ label: label.slice(0, 60), href });
};
/** Normalized key for de-duplicating unanswered questions. */
const GENERIC = new Set(['mein', 'main', 'wala', 'wali', 'gift', 'gifts', 'tohfa', 'item', 'items', 'product', 'products', 'cheap', 'best', 'new', 'good']);

/**
 * The fuzzy search matches any one word, so "smart watch" also finds "Smart Building Blocks". Keep the cards
 * whose searchable text (title, brand, tags, category names) contains the most query words, best first;
 * generic words like "gift" do not count. Returns [] when nothing matches well enough.
 */
async function bestMatches<T extends { id: string }>(cards: T[], query: string): Promise<T[]> {
  const words = query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2 && !GENERIC.has(w));
  if (!words.length || !cards.length) return cards.slice(0, 6);
  const docs = await Product.find({ _id: { $in: cards.map((c) => new Types.ObjectId(c.id)) } }).select('title searchText').lean();
  const text = new Map(docs.map((d) => [String(d._id), `${d.title} ${d.searchText ?? ''}`.toLowerCase()]));
  const score = (c: T) => {
    const t = text.get(c.id) ?? '';
    return words.filter((w) => t.includes(w) || t.includes(w.replace(/e?s$/, ''))).length;
  };
  const scored = cards.map((c) => ({ c, s: score(c) }));
  const top = Math.max(0, ...scored.map((x) => x.s));
  // Better to say "not found" than to show toys for "smart watch": short queries need every word.
  const needed = words.length <= 2 ? words.length : words.length - 1;
  if (top < needed) return [];
  return scored.filter((x) => x.s === top).map((x) => x.c).slice(0, 6);
}

export const gapKey = (q: string) => q.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);

const tools: Record<string, Tool> = {
  search_help: {
    scopes: ['buyer', 'seller', 'admin'],
    decl: {
      name: 'search_help',
      description:
        'Search the Souqly help knowledge base written by the Souqly team (policies, delivery, returns, payments, selling, fees, how-to). Call this FIRST for any question about how Souqly works.',
      parameters: { type: 'OBJECT', properties: { query: { type: 'STRING', description: 'The question in a few keywords' } }, required: ['query'] },
    },
    run: async (args, ctx) => {
      const query = str(args.query, 200);
      if (!query) return { results: [] };
      const audience = { $in: ['all', ctx.scope] };
      let rows = await AssistantKnowledge.find({ active: true, audience, $text: { $search: query } }, { score: { $meta: 'textScore' } })
        .sort({ score: { $meta: 'textScore' } })
        .limit(4)
        .lean();
      if (!rows.length) {
        const words = gapKey(query).split(' ').filter((w) => w.length > 2).slice(0, 5);
        if (words.length) rows = await AssistantKnowledge.find({ active: true, audience, question: { $regex: words.map(escapeRegex).join('|'), $options: 'i' } }).limit(4).lean();
      }
      if (rows.length) await AssistantKnowledge.updateMany({ _id: { $in: rows.map((r) => r._id) } }, { $inc: { hits: 1 } });
      return { results: rows.map((r) => ({ question: r.question, answer: r.answer })) };
    },
  },

  report_unanswered: {
    scopes: ['buyer', 'seller', 'admin'],
    decl: {
      name: 'report_unanswered',
      description: 'Call this when you cannot answer a question about Souqly from the tools and knowledge base, so the Souqly team can add the answer.',
      parameters: { type: 'OBJECT', properties: { question: { type: 'STRING', description: 'The user question, short' } }, required: ['question'] },
    },
    run: async (args, ctx) => {
      const question = str(args.question, 300);
      const key = question ? gapKey(question) : '';
      if (!question || key.length < 3) return { ok: false };
      await AssistantGap.updateOne(
        { scope: ctx.scope, key },
        { $inc: { count: 1 }, $set: { lastAt: new Date(), resolved: false }, $setOnInsert: { question } },
        { upsert: true },
      );
      return { ok: true };
    },
  },

  search_products: {
    scopes: ['buyer'],
    decl: {
      name: 'search_products',
      description: 'Search products currently for sale on Souqly. Prices are in PKR.',
      parameters: {
        type: 'OBJECT',
        properties: {
          query: { type: 'STRING', description: 'What to look for, e.g. "wireless earbuds"' },
          maxPricePkr: { type: 'NUMBER', description: 'Optional maximum price in PKR' },
          minPricePkr: { type: 'NUMBER', description: 'Optional minimum price in PKR' },
          sort: { type: 'STRING', enum: ['relevance', 'price_asc', 'price_desc', 'rating', 'best_selling', 'newest'] },
        },
        required: ['query'],
      },
    },
    run: async (args, ctx) => {
      const max = num(args.maxPricePkr);
      const min = num(args.minPricePkr);
      const parsed = productListQuerySchema.safeParse({
        q: str(args.query),
        ...(max !== undefined ? { priceMax: Math.max(0, Math.round(max * 100)) } : {}),
        ...(min !== undefined ? { priceMin: Math.max(0, Math.round(min * 100)) } : {}),
        ...(typeof args.sort === 'string' ? { sort: args.sort } : {}),
        limit: 24,
      });
      const q = parsed.success ? parsed.data : productListQuerySchema.parse({ q: str(args.query), limit: 24 });
      const { cards: all } = await listProducts(q, { skipLog: true }); // assistant queries must not feed public trending
      const cards = await bestMatches(all, q.q ?? '');
      for (const c of cards.slice(0, 6)) {
        if (ctx.products.length < 6 && !ctx.products.some((p) => p.slug === c.slug)) {
          ctx.products.push({ slug: c.slug, title: c.title, image: c.image, price: c.flash?.price ?? c.price, ratingAvg: c.ratingAvg, store: c.store.name });
        }
      }
      if (q.q) addLink(ctx, `Search: ${q.q}`, `/search?q=${encodeURIComponent(q.q)}`);
      return {
        count: cards.length,
        products: cards.slice(0, 6).map((c) => ({
          title: c.title.slice(0, 80),
          pricePkr: pkr(c.flash?.price ?? c.price),
          discountPct: c.discountPct,
          rating: c.ratingAvg,
          reviews: c.ratingCount,
          store: c.store.name.slice(0, 60),
          freeShipping: c.freeShipping,
          cashOnDelivery: c.cod,
          link: `/p/${c.slug}`,
        })),
      };
    },
  },

  list_categories: {
    scopes: ['buyer', 'seller'],
    decl: { name: 'list_categories', description: 'List the main product categories of Souqly.' },
    run: async (_args, ctx) => {
      const cats = await getTopCategories();
      return { categories: cats.slice(0, 30).map((c) => ({ name: c.name.en, urdu: c.name.ur, link: `/c/${c.slug}`, sub: c.children.slice(0, 8).map((s) => s.name.en) })), localeHint: ctx.scope };
    },
  },

  my_orders: {
    scopes: ['buyer'],
    needsUser: true,
    decl: { name: 'my_orders', description: "List the signed-in user's most recent orders with their status." },
    run: async (_args, ctx) => {
      const { items } = await listBuyerOrders(ctx.req.user!.id, buyerOrderListQuerySchema.parse({ limit: 8 }));
      addLink(ctx, 'My orders', '/account/orders');
      return {
        orders: items.map((o) => ({ number: o.number, status: o.status, totalPkr: pkr(o.total), store: o.store.name, items: o.items.map((i) => `${i.title} x${i.qty}`).slice(0, 4), placedAt: o.createdAt, link: `/account/orders/${o.number}` })),
      };
    },
  },

  order_details: {
    scopes: ['buyer'],
    needsUser: true,
    decl: {
      name: 'order_details',
      description: "Details and delivery tracking of one of the signed-in user's own orders.",
      parameters: { type: 'OBJECT', properties: { orderNumber: { type: 'STRING' } }, required: ['orderNumber'] },
    },
    run: async (args, ctx) => {
      const number = str(args.orderNumber, 40)?.toUpperCase();
      if (!number) return { error: 'order number missing' };
      try {
        const o = await getBuyerOrder(ctx.req.user!.id, number);
        addLink(ctx, `Order ${o.number}`, `/account/orders/${encodeURIComponent(o.number)}`);
        return {
          number: o.number,
          status: o.status,
          store: o.store.name,
          totalPkr: pkr(o.total),
          payment: o.payment,
          items: o.items.map((i) => ({ title: i.title, qty: i.qty, pricePkr: pkr(i.price) })),
          tracking: o.trackingSteps.map((s) => ({ step: s.status, done: s.done, at: s.at })),
          canCancel: o.canCancel,
          placedAt: o.createdAt,
        };
      } catch {
        return { error: 'No order with that number on this account' };
      }
    },
  },

  store_overview: {
    scopes: ['seller'],
    perm: PERMISSIONS.STORE_DASHBOARD,
    decl: { name: 'store_overview', description: "The seller's own store KPIs for the last 30 days, the to-do counts (orders to confirm/pack/ship, returns, low stock, unanswered questions) and the store health score." },
    run: async (_args, ctx) => {
      const d = await getDashboard(ctx.req.store!, '30d');
      addLink(ctx, 'Seller dashboard', '/seller');
      return {
        store: ctx.req.store!.name,
        last30Days: { salesPkr: pkr(d.kpis.sales.value), orders: d.kpis.orders.value, visitors: d.kpis.visitors.value, conversionPct: d.kpis.conversion.value, avgOrderValuePkr: pkr(d.kpis.avgOrderValue.value) },
        todo: d.todo,
        healthScore: d.healthScore.score,
      };
    },
  },

  store_orders: {
    scopes: ['seller'],
    perm: PERMISSIONS.STORE_ORDERS_VIEW,
    decl: {
      name: 'store_orders',
      description: "The seller's own recent orders, optionally filtered by status.",
      parameters: { type: 'OBJECT', properties: { status: { type: 'STRING', enum: [...ORDER_STATUSES] } } },
    },
    run: async (args, ctx) => {
      const status = typeof args.status === 'string' && (ORDER_STATUSES as readonly string[]).includes(args.status) ? args.status : undefined;
      const { items, counts } = await listStoreOrders(ctx.req.store!, sellerOrderListQuerySchema.parse({ limit: 10, ...(status ? { status } : {}) }));
      addLink(ctx, 'Orders', status ? `/seller/orders?status=${status}` : '/seller/orders');
      // Buyer contact details stay in the Seller Center; the assistant only needs the order summary.
      return { counts, orders: items.map((o) => ({ number: o.number, status: o.status, totalPkr: pkr(o.total), items: o.items.map((i) => `${i.title} x${i.qty}`).slice(0, 4), placedAt: o.createdAt, link: `/seller/orders/${o.id}` })) };
    },
  },

  low_stock: {
    scopes: ['seller'],
    perm: PERMISSIONS.STORE_PRODUCTS_VIEW,
    decl: { name: 'low_stock', description: "The seller's own products that are low on stock or sold out." },
    run: async (_args, ctx) => {
      const { items } = await listInventory(ctx.req.store!._id, { limit: 15, lowStock: true });
      addLink(ctx, 'Inventory', '/seller/inventory');
      return { items: items.map((r) => ({ title: r.title, sku: r.sku, options: r.options, available: r.available })) };
    },
  },

  platform_overview: {
    scopes: ['admin'],
    perm: PERMISSIONS.ADMIN_DASHBOARD,
    decl: { name: 'platform_overview', description: 'Admin overview: work waiting for the team (stores and products to review, open tickets, open reports) and orders/GMV of the last 24 hours and 30 days.' },
    run: async (_args, ctx) => {
      const day = new Date(Date.now() - 86_400_000);
      const month = new Date(Date.now() - 30 * 86_400_000);
      const totals = (since: Date) =>
        Order.aggregate<{ gmv: number; orders: number }>([{ $match: { createdAt: { $gte: since }, status: { $nin: ['pending_payment', 'cancelled'] } } }, { $group: { _id: null, gmv: { $sum: '$total' }, orders: { $sum: 1 } } }]);
      const [pendingStores, pendingProducts, openTickets, openReports, [d], [m]] = await Promise.all([
        Store.countDocuments({ status: 'pending' }),
        Product.countDocuments({ status: 'pending_review', deletedAt: { $exists: false } }),
        Ticket.countDocuments({ status: { $in: ['open', 'pending'] } }),
        Report.countDocuments({ status: { $in: ['open', 'pending'] } }).catch(() => 0),
        totals(day),
        totals(month),
      ]);
      addLink(ctx, 'Admin dashboard', '/admin');
      if (pendingStores) addLink(ctx, 'Stores to review', '/admin/stores?status=pending');
      if (pendingProducts) addLink(ctx, 'Products to review', '/admin/products?status=pending_review');
      if (openTickets) addLink(ctx, 'Support tickets', '/admin/support');
      return {
        waiting: { pendingStores, pendingProducts, openTickets, openReports },
        last24h: { orders: d?.orders ?? 0, gmvPkr: pkr(d?.gmv ?? 0) },
        last30d: { orders: m?.orders ?? 0, gmvPkr: pkr(m?.gmv ?? 0) },
      };
    },
  },

  find_store: {
    scopes: ['admin'],
    perm: PERMISSIONS.ADMIN_STORES_VIEW,
    decl: {
      name: 'find_store',
      description: 'Admin: look up stores by name and show their status.',
      parameters: { type: 'OBJECT', properties: { name: { type: 'STRING' } }, required: ['name'] },
    },
    run: async (args, ctx) => {
      const name = str(args.name, 60);
      if (!name) return { stores: [] };
      const rows = await Store.find({ name: { $regex: escapeRegex(name), $options: 'i' } }).select('name slug status createdAt ratingAvg').limit(8).lean();
      for (const s of rows.slice(0, 3)) addLink(ctx, s.name, `/admin/stores/${String(s._id)}`);
      return { stores: rows.map((s) => ({ name: s.name, status: s.status, rating: s.ratingAvg ?? 0, since: s.createdAt, link: `/admin/stores/${String(s._id as Types.ObjectId)}` })) };
    },
  },
  propose_cancel_order: {
    scopes: ['buyer'],
    needsUser: true,
    decl: {
      name: 'propose_cancel_order',
      description: "Offer the user a Cancel button for one of their own orders (only while it is not packed yet). Nothing is cancelled until the user taps Confirm.",
      parameters: { type: 'OBJECT', properties: { orderNumber: { type: 'STRING' } }, required: ['orderNumber'] },
    },
    run: async (args, ctx) => {
      const number = str(args.orderNumber, 40)?.toUpperCase();
      const o = number ? await Order.findOne({ number, buyerId: new Types.ObjectId(ctx.req.user!.id) }).lean<OrderLean>() : null;
      if (!o) return { error: 'No order with that number on this account' };
      if (!BUYER_CANCELLABLE.includes(o.status)) return { error: `Cannot cancel: order is ${o.status}` };
      ctx.actions.push(proposeCancel(ctx.lang, o));
      return { proposed: true, note: 'A Confirm button is shown to the user.' };
    },
  },

  propose_reorder: {
    scopes: ['buyer'],
    needsUser: true,
    decl: {
      name: 'propose_reorder',
      description: "Offer a button that puts the items of one of the user's past orders back into their cart.",
      parameters: { type: 'OBJECT', properties: { orderNumber: { type: 'STRING' } }, required: ['orderNumber'] },
    },
    run: async (args, ctx) => {
      const number = str(args.orderNumber, 40)?.toUpperCase();
      const o = number ? await Order.findOne({ number, buyerId: new Types.ObjectId(ctx.req.user!.id) }).lean<OrderLean>() : null;
      if (!o) return { error: 'No order with that number on this account' };
      ctx.actions.push(proposeReorder(ctx.lang, o));
      return { proposed: true };
    },
  },

  propose_bulk_orders: {
    scopes: ['seller'],
    perm: PERMISSIONS.STORE_ORDERS_MANAGE,
    decl: {
      name: 'propose_bulk_orders',
      description: "Offer the seller a button to confirm ALL new orders, or mark ALL confirmed orders as packed. Nothing changes until they tap Confirm.",
      parameters: { type: 'OBJECT', properties: { step: { type: 'STRING', enum: ['confirm', 'pack'] } }, required: ['step'] },
    },
    run: async (args, ctx) => {
      const step = args.step === 'pack' ? 'pack' : 'confirm';
      const rows = await storeOrdersIn(ctx.req.store!._id, step === 'pack' ? 'confirmed' : 'placed');
      if (!rows.length) return { proposed: false, reason: 'no matching orders' };
      ctx.actions.push(proposeBulk(ctx.lang, step, rows));
      return { proposed: true, orders: rows.length };
    },
  },

  propose_approvals: {
    scopes: ['admin'],
    decl: { name: 'propose_approvals', description: 'Admin: list the stores and products waiting longest for review and offer an Approve button for each.' },
    run: async (_args, ctx) => {
      const p = await pendingReviews(ctx.lang, ctx.req);
      ctx.actions.push(...p.actions);
      return { stores: p.stores.map((s) => s.name), products: p.products.map((x) => x.title), buttonsShown: p.actions.length };
    },
  },
};

function allowed(t: Tool, scope: AssistantScope, req: Request): boolean {
  if (!t.scopes.includes(scope) || (t.needsUser && !req.user)) return false;
  if (!t.perm) return true;
  const granted = t.perm.startsWith('store.') ? req.storePermissions : req.user?.permissions;
  return !!granted?.includes(t.perm);
}

export function toolsFor(scope: AssistantScope, req: Request): Tool[] {
  return Object.values(tools).filter((t) => allowed(t, scope, req));
}

export async function runTool(name: string, args: Record<string, unknown>, ctx: ToolContext): Promise<unknown> {
  const tool = tools[name];
  if (!tool || !allowed(tool, ctx.scope, ctx.req)) return { error: `Unknown tool ${name}` };
  return tool.run(args ?? {}, ctx);
}
