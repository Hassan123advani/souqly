import { buyerOrderListQuerySchema, type AssistantScope } from '@souqly/shared';
import { Types } from 'mongoose';
import { escapeRegex } from '../../lib/text';
import { getDashboard } from '../seller/dashboard.service';
import { listInventory } from '../inventory/inventory.service';
import { Order, type OrderLean } from '../orders/order.model';
import { listBuyerOrders } from '../orders/orders.service';
import { Store } from '../stores/store.model';
import { BUYER_CANCELLABLE, pendingReviews, proposeBulk, proposeCancel, proposeReorder, storeOrdersIn } from './assistant.actions';
import { rs, statusWord, tr, type Lang } from './assistant.i18n';
import { AssistantKnowledge } from './assistant.model';
import { runTool, type ToolContext } from './assistant.tools';

/**
 * Built-in "smart" engine: keyword intents (English, Roman Urdu, Urdu) + live database reads + the admin
 * knowledge base. Needs no AI key and costs nothing; Gemini (when available) is tried first.
 */
const has = (text: string, re: RegExp) => re.test(text);

const RX = {
  greet: /^(hi|hello|hey|salam|salaam|assalam|aoa|asalam|السلام|سلام|hola)\b/i,
  thanks: /\b(thanks|thank you|shukriya|shukria|thx|jazakallah|شکریہ)\b/i,
  cancel: /\b(cancel|cancle|mansookh|band kar|nahi chahiye)\b|منسوخ|کینسل/i,
  reorder: /\b(reorder|re-order|order again|dobara|phir se (mangwa|order)|same order)\b|دوبارہ/i,
  order: /\b(orders?|track|tracking|parcel|delivery|deliver|kahan|status|shipment|courier)\b|آرڈر|ٹریک|ڈیلیوری/i,
  product: /\b(chahiye|chahye|chaiye|dikhao|dikha|find|search|show me|buy|lena|leni|kharid|khareed|recommend|suggest|under|below|budget|sasta|cheap|gift|tohfa)\b|چاہیے|دکھائیں|خریدنا/i,
  lowStock: /\b(stock|khatam|low|inventory|restock|out of stock)\b|اسٹاک|ختم/i,
  confirm: /\b(confirm|accept|qabool|approve all)\b|کنفرم/i,
  pack: /\b(pack|packed|packing|ship|dispatch|bhej)\b|پیک|بھیج/i,
  summary: /\b(today|aaj|summary|dashboard|attention|sales|report|kaisa|kaise chal|performance|kya karna|todo|to-do|kaam)\b|آج|خلاصہ|سیلز/i,
  pending: /\b(pending|review|approve|approval|ruka|ruke|manzoor|waiting)\b|منظور|ریویو/i,
  storeLookup: /\b(?:store|shop|dukan)\s+(?:named\s+|called\s+|ka naam\s+)?["']?([\p{L}\p{N}][\p{L}\p{N} &'-]{1,40})/iu,
  numbers: /\b(gmv|revenue|numbers|stats|24|orders today|kitne orders)\b/i,
  orderNumber: /\bSQ-\d{6}-[A-Z0-9]{3,6}(?:-[A-Z0-9])?\b/i,
};

/** Roman-Urdu / Urdu words → the English words used in the knowledge base. */
const SYNONYMS: [RegExp, string][] = [
  [/\b(wapsi|wapas|wapis|return|lautana)\b|واپس/gi, ' return returns '],
  [/\b(paisa|paise|payment|adaigi|pay|jazzcash|easypaisa|card)\b|ادائیگی/gi, ' payment pay '],
  [/\b(cod|cash on delivery|cash)\b/gi, ' cash delivery cod '],
  [/\b(bechna|bechne|sell|seller|dukan|dukaan|store khol)\b|بیچ/gi, ' sell selling start '],
  [/\b(commission|fees?|charges?|kharcha|plan|plans)\b/gi, ' commission cost plans '],
  [/\b(kitne din|kab tak|days)\b/gi, ' days '],
  [/\b(madad|help|support|rabta|contact)\b|مدد/gi, ' help contact '],
  [/\b(product add|add product|listing|item dalna)\b/gi, ' add product '],
  [/\b(payout|paise kab|payment kab)\b/gi, ' paid payout '],
];
const STOP = new Set(
  'the a an is are was do does i me my you your how what when where why can could will to of in on for and or it this that please kya hai hain ka ki ke ko se mein main mujhe mera meri aap kaise kab kahan kitne koi bhi ho hoga tha karna karo karein kar raha rahi with about from at be have has'.split(' '),
);
const tokens = (s: string) => [...new Set(s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2 && !STOP.has(w)))];

type K = { _id: Types.ObjectId; question: string; answer: string };
let kCache: { at: number; scope: AssistantScope; rows: K[] }[] = [];

async function knowledgeFor(scope: AssistantScope): Promise<K[]> {
  const hit = kCache.find((c) => c.scope === scope && Date.now() - c.at < 30_000);
  if (hit) return hit.rows;
  const rows = await AssistantKnowledge.find({ active: true, audience: { $in: ['all', scope] } }).select('question answer').limit(500).lean<K[]>();
  kCache = [...kCache.filter((c) => c.scope !== scope), { at: Date.now(), scope, rows }];
  return rows;
}
/** Admin edits must show up immediately in the smart engine too. */
export function clearKnowledgeCache() {
  kCache = [];
}

/** Best knowledge-base answer by word overlap (question words weigh 3×, answer words 1×). */
export async function matchKnowledge(scope: AssistantScope, text: string): Promise<K | null> {
  let expanded = text;
  for (const [re, add] of SYNONYMS) if (re.test(text)) expanded += add;
  const q = tokens(expanded);
  if (!q.length) return null;
  let best: { k: K; score: number; qHits: number } | null = null;
  for (const k of await knowledgeFor(scope)) {
    const qt = new Set(tokens(k.question));
    const at = new Set(tokens(k.answer));
    let score = 0;
    let qHits = 0;
    for (const w of q) {
      const inQ = [...qt].some((x) => x === w || (w.length > 4 && (x.startsWith(w) || w.startsWith(x))));
      if (inQ) {
        score += 3;
        qHits++;
      } else if (at.has(w)) score += 1;
    }
    if (!best || score > best.score) best = { k, score, qHits };
  }
  if (!best || best.qHits === 0 || best.score < Math.min(4, q.length * 2)) return null;
  await AssistantKnowledge.updateOne({ _id: best.k._id }, { $inc: { hits: 1 } });
  return best.k;
}

/** "under 3000", "3000 se kam", "3k tak", "budget 5,000" → max price in PKR. */
function maxPrice(text: string): number | undefined {
  const m =
    /(?:under|below|less than|upto|up to|within|max|budget|andar)\s*(?:rs\.?|pkr)?\s*([\d,.]+)\s*(k)?/i.exec(text) ??
    /(?:rs\.?|pkr)?\s*([\d,.]+)\s*(k)?\s*(?:se kam|tak|ke andar|se neeche|or less|max)/i.exec(text);
  if (!m) return undefined;
  const n = Number(m[1]!.replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n * (m[2] ? 1000 : 1) : undefined;
}

const FILLER =
  /\b(mujhe|muje|mere liye|koi|mein|mai|main|wala|wali|ek|achha|acha|accha|sa|si|chahiye|chahye|chaiye|dikhao|dikha|do|please|plz|find|search|show me|show|buy|lena|leni|kharidna|khareedna|i want|i need|want|need|looking for|for me|a|an|some|under|below|less than|budget|se kam|tak|ke andar|rs\.?|pkr|price|recommend|suggest|best|good|cheap|sasta|sasti)\b|[\d,.]+k?/gi;

async function searchProducts(ctx: ToolContext, lang: Lang, text: string): Promise<string | null> {
  const query = text.replace(FILLER, ' ').replace(/[?!.]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (query.length < 2) return null;
  const max = maxPrice(text);
  const r = (await runTool('search_products', { query, ...(max ? { maxPricePkr: max } : {}) }, ctx)) as { count?: number; products?: { title: string; pricePkr: number; store: string }[] };
  if (!r.count) return null;
  return tr(lang, 'productsFound');
}

// ---------------------------------------------------------------------------------------------

async function buyer(ctx: ToolContext, lang: Lang, text: string): Promise<string> {
  const req = ctx.req;
  const number = RX.orderNumber.exec(text)?.[0]?.toUpperCase();
  const wantsCancel = has(text, RX.cancel);
  const wantsReorder = has(text, RX.reorder);
  const aboutOrders = number || wantsCancel || wantsReorder || has(text, RX.order);

  // Policy questions ("delivery kitne din mein?") are better answered by the knowledge base than by an order list.
  if (aboutOrders && !number && !wantsCancel && !wantsReorder) {
    const k = await matchKnowledge('buyer', text);
    if (k && !/\b(my|mera|meri|mere)\b|میرا|میری/i.test(text)) return k.answer;
  }

  if (aboutOrders) {
    if (!req.user) return tr(lang, 'loginFirst');
    const uid = new Types.ObjectId(req.user.id);
    if (number) {
      const o = await Order.findOne({ number, buyerId: uid }).lean<OrderLean>();
      if (!o) return tr(lang, 'orderNotFound', { number });
      const store = await Store.findById(o.storeId).select('name').lean();
      const line = tr(lang, 'orderDetail', { number: o.number, store: store?.name ?? '', status: statusWord(lang, o.status), total: rs(o.total) });
      ctx.links.push({ label: o.number, href: `/account/orders/${encodeURIComponent(o.number)}` });
      if (wantsCancel) {
        if (!BUYER_CANCELLABLE.includes(o.status)) return `${line}\n${tr(lang, 'cannotCancel', { status: statusWord(lang, o.status) })}`;
        ctx.actions.push(proposeCancel(lang, o));
      }
      if (wantsReorder) ctx.actions.push(proposeReorder(lang, o));
      return line;
    }
    if (wantsCancel) {
      const rows = await Order.find({ buyerId: uid, status: { $in: BUYER_CANCELLABLE } }).sort({ createdAt: -1 }).limit(3).lean<OrderLean[]>();
      if (!rows.length) return tr(lang, 'noneCancellable');
      for (const o of rows) ctx.actions.push(proposeCancel(lang, o));
      return tr(lang, 'pickCancel');
    }
    if (wantsReorder) {
      const rows = await Order.find({ buyerId: uid, status: 'delivered' }).sort({ createdAt: -1 }).limit(3).lean<OrderLean[]>();
      if (!rows.length) return tr(lang, 'noOrders');
      for (const o of rows) ctx.actions.push(proposeReorder(lang, o));
      return tr(lang, 'pickReorder');
    }
    const { items } = await listBuyerOrders(req.user.id, buyerOrderListQuerySchema.parse({ limit: 5 }));
    if (!items.length) return tr(lang, 'noOrders');
    ctx.links.push({ label: 'My orders', href: '/account/orders' });
    return [tr(lang, 'ordersHeader'), ...items.map((o) => tr(lang, 'orderLine', { number: o.number, store: o.store.name, status: statusWord(lang, o.status), total: rs(o.total) }))].join('\n');
  }

  const productFirst = has(text, RX.product) || maxPrice(text) !== undefined;
  if (productFirst) {
    const found = await searchProducts(ctx, lang, text);
    if (found) return found;
  }
  const k = await matchKnowledge('buyer', text);
  if (k) return k.answer;
  if (!productFirst) {
    const found = await searchProducts(ctx, lang, text);
    if (found) return found;
  }
  // A clear shopping request with no match: say so (and suggest browsing) instead of "I didn't understand".
  if (productFirst) return tr(lang, 'productsNone');
  return '';
}

async function seller(ctx: ToolContext, lang: Lang, text: string): Promise<string> {
  const req = ctx.req;
  const store = req.store!;
  const perms = req.storePermissions ?? [];
  const canManage = perms.includes('store.orders.manage');

  if (has(text, RX.confirm) && perms.includes('store.orders.view')) {
    const rows = await storeOrdersIn(store._id, 'placed');
    if (!rows.length) return tr(lang, 'nothingToConfirm');
    if (canManage) ctx.actions.push(proposeBulk(lang, 'confirm', rows));
    ctx.links.push({ label: 'Orders', href: '/seller/orders?status=placed' });
    return tr(lang, 'confirmOffer', { count: rows.length });
  }
  if (has(text, RX.pack) && perms.includes('store.orders.view')) {
    const rows = await storeOrdersIn(store._id, 'confirmed');
    if (!rows.length) return tr(lang, 'nothingToPack');
    if (canManage) ctx.actions.push(proposeBulk(lang, 'pack', rows));
    ctx.links.push({ label: 'Orders', href: '/seller/orders?status=confirmed' });
    return tr(lang, 'packOffer', { count: rows.length });
  }
  if (has(text, RX.lowStock) && perms.includes('store.products.view')) {
    const { items } = await listInventory(store._id, { limit: 10, lowStock: true });
    ctx.links.push({ label: 'Inventory', href: '/seller/inventory' });
    if (!items.length) return tr(lang, 'lowStockNone');
    return [tr(lang, 'lowStockHeader'), ...items.map((r) => tr(lang, 'lowStockLine', { title: r.title, available: r.available }))].join('\n');
  }
  if (has(text, RX.summary) || has(text, RX.order)) {
    if (perms.includes('store.dashboard.view') && (has(text, RX.summary) || !perms.includes('store.orders.view'))) {
      const d = await getDashboard(store, '30d');
      ctx.links.push({ label: 'Dashboard', href: '/seller' });
      if (d.todo.toConfirm > 0 && canManage) {
        const rows = await storeOrdersIn(store._id, 'placed');
        if (rows.length) ctx.actions.push(proposeBulk(lang, 'confirm', rows));
      }
      return tr(lang, 'sellerSummary', {
        store: store.name,
        sales: rs(d.kpis.sales.value),
        orders: d.kpis.orders.value,
        health: d.healthScore.score,
        toConfirm: d.todo.toConfirm,
        toPack: d.todo.toPack,
        toShip: d.todo.toShip,
        returns: d.todo.returnRequests,
        lowStock: d.todo.lowStock,
        questions: d.todo.unansweredQuestions,
      });
    }
    if (perms.includes('store.orders.view')) {
      const grouped = await Order.aggregate<{ _id: string; n: number }>([{ $match: { storeId: store._id } }, { $group: { _id: '$status', n: { $sum: 1 } } }]);
      const n = (s: string) => grouped.find((g) => g._id === s)?.n ?? 0;
      ctx.links.push({ label: 'Orders', href: '/seller/orders' });
      return tr(lang, 'storeOrdersCounts', { placed: n('placed'), confirmed: n('confirmed'), packed: n('packed'), shipped: n('shipped') });
    }
  }
  const k = await matchKnowledge('seller', text);
  return k?.answer ?? '';
}

async function admin(ctx: ToolContext, lang: Lang, text: string): Promise<string> {
  const req = ctx.req;
  const lookup = RX.storeLookup.exec(text)?.[1]?.trim();
  if (lookup && req.user?.permissions.includes('admin.stores.view') && !has(text, RX.pending)) {
    const rows = await Store.find({ name: { $regex: escapeRegex(lookup), $options: 'i' } }).select('name status').limit(6).lean();
    if (!rows.length) return tr(lang, 'storesNone', { name: lookup });
    for (const s of rows.slice(0, 3)) ctx.links.push({ label: s.name, href: `/admin/stores/${String(s._id)}` });
    return [tr(lang, 'storesFound'), ...rows.map((s) => tr(lang, 'storeLine', { name: s.name, status: statusWord(lang, s.status) }))].join('\n');
  }
  if (has(text, RX.pending)) {
    const p = await pendingReviews(lang, req);
    if (!p.actions.length) return tr(lang, 'nothingPending');
    ctx.actions.push(...p.actions);
    return tr(lang, 'approveOffer');
  }
  if (has(text, RX.summary) || has(text, RX.numbers) || has(text, RX.order)) {
    const r = (await runTool('platform_overview', {}, ctx)) as {
      waiting?: { pendingStores: number; pendingProducts: number; openTickets: number; openReports: number };
      last24h?: { orders: number; gmvPkr: number };
      last30d?: { orders: number; gmvPkr: number };
    };
    if (r.waiting && r.last24h && r.last30d) {
      return tr(lang, 'adminOverview', {
        stores: r.waiting.pendingStores,
        products: r.waiting.pendingProducts,
        tickets: r.waiting.openTickets,
        reports: r.waiting.openReports,
        orders24: r.last24h.orders,
        gmv24: rs(r.last24h.gmvPkr * 100),
        orders30: r.last30d.orders,
        gmv30: rs(r.last30d.gmvPkr * 100),
      });
    }
  }
  const k = await matchKnowledge('admin', text);
  return k?.answer ?? '';
}

export async function smartReply(ctx: ToolContext, lang: Lang, text: string): Promise<string> {
  const clean = text.trim();
  if (has(clean, RX.thanks) && clean.length < 40) return tr(lang, 'thanks');
  if (has(clean, RX.greet) && clean.split(/\s+/).length <= 3) return tr(lang, 'greeting');
  const answer = ctx.scope === 'buyer' ? await buyer(ctx, lang, clean) : ctx.scope === 'seller' ? await seller(ctx, lang, clean) : await admin(ctx, lang, clean);
  if (answer) return answer;
  await runTool('report_unanswered', { question: clean.slice(0, 300) }, ctx);
  return tr(lang, 'notUnderstood');
}

