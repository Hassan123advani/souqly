import type { AssistantReply } from '@souqly/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { integrations } from '../../config/env';
import { staffAgent } from '../../test/billingFixtures';
import { makeCategoryTree, makeProduct } from '../../test/catalogFixtures';
import { invalidateStoreIndex } from '../catalog/catalog.service';
import { Product } from '../catalog/product.model';
import { Order } from '../orders/order.model';
import { addStaff, api, key, makeBuyer, makeItem, makeSeller } from '../orders/orderTestFixtures';
import { clearSettingsCache, setSetting } from '../settings/settings.service';
import { Store } from '../stores/store.model';
import { AssistantGap, AssistantKnowledge } from './assistant.model';
import { clearKnowledgeCache } from './assistant.rules';
import { resetGeminiCooldown } from './assistant.service';
import { generate, GeminiUnavailableError } from './gemini.client';

vi.mock('./gemini.client', async (orig) => ({ ...(await orig<typeof import('./gemini.client')>()), generate: vi.fn() }));
const gen = vi.mocked(generate);

type Buyer = Awaited<ReturnType<typeof makeBuyer>>;
type Seller = Awaited<ReturnType<typeof makeSeller>>;
const ask = (text: string, locale = 'en') => ({ messages: [{ role: 'user', text }], locale });
const reply = (res: { body: { data: AssistantReply } }) => res.body.data;

async function place(b: Buyer, items: { productId: string; variantId: string; qty: number }[]) {
  for (const it of items) await b.agent.post(api('/cart/items')).send(it);
  const res = await b.agent.post(api('/checkout')).send({ addressId: b.addressId, paymentMethod: 'cod', idempotencyKey: key() });
  expect(res.status).toBe(201);
  return res.body.data as { orders: { id: string; number: string }[] };
}

const original = integrations.hasGemini;
let buyer: Buyer;
let sellerA: Seller;
let sellerB: Seller;
let itemA: Awaited<ReturnType<typeof makeItem>>;

beforeAll(async () => {
  (integrations as { hasGemini: boolean }).hasGemini = false; // the free engine: no AI key
  [buyer, sellerA, sellerB] = await Promise.all([makeBuyer(), makeSeller('Smart A'), makeSeller('Smart B')]);
  itemA = await makeItem(sellerA.store._id, 100_000, 20);
  const { sub } = await makeCategoryTree();
  await makeProduct({ storeId: sellerA.store._id, category: sub, title: 'Wireless Earbuds Pro', price: 250_000, stock: 30 });
  await makeProduct({ storeId: sellerB.store._id, category: sub, title: 'Wireless Earbuds Max', price: 900_000, stock: 30 });
  await AssistantKnowledge.create({ question: 'How many days do I have to return an item?', answer: 'You can return most items within 7 days of delivery.', audience: 'all' });
  invalidateStoreIndex();
});
afterAll(() => {
  (integrations as { hasGemini: boolean }).hasGemini = original;
});
beforeEach(async () => {
  gen.mockReset();
  resetGeminiCooldown();
  clearKnowledgeCache();
  await setSetting('featureFlags', { aiAssistant: true });
  clearSettingsCache();
});

describe('smart engine (no AI key)', () => {
  it('finds products within a Roman-Urdu budget and replies in Roman Urdu', async () => {
    const r = reply(await buyer.agent.post(api('/assistant/chat')).send(ask('wireless earbuds chahiye 3000 se kam')));
    expect(r.engine).toBe('smart');
    expect(r.voice).toBe('rur');
    expect(r.products.map((p) => p.title)).toEqual(['Wireless Earbuds Pro']);
    expect(gen).not.toHaveBeenCalled();
  });

  it('answers policy questions from the knowledge base (Roman Urdu synonyms)', async () => {
    const r = reply(await buyer.agent.post(api('/assistant/chat')).send(ask('wapsi kitne din mein ho sakti hai?')));
    expect(r.text).toContain('7 days');
  });

  it('asks guests to log in for orders, greets, and logs what it cannot answer', async () => {
    const { xhr } = await import('../../test/helpers');
    expect(reply(await xhr().post(api('/assistant/chat')).send(ask('where is my order?'))).text).toContain('/login');
    expect(reply(await xhr().post(api('/assistant/chat')).send(ask('salam'))).text).toMatch(/Hello|Assalam/);
    await xhr().post(api('/assistant/chat')).send(ask('qwzx plorb vintage typewriter ribbons'));
    expect(await AssistantGap.countDocuments({ scope: 'buyer', key: /typewriter/ })).toBe(1);
  });

  it('falls back to the smart engine when Gemini refuses, then skips Gemini for a while', async () => {
    (integrations as { hasGemini: boolean }).hasGemini = true;
    try {
      gen.mockRejectedValue(new GeminiUnavailableError('Gemini API 403', 403));
      const first = await buyer.agent.post(api('/assistant/chat')).send(ask('hello'));
      expect(first.status).toBe(200);
      expect(reply(first).engine).toBe('smart');
      expect(JSON.stringify(first.body)).not.toContain('403');
      await buyer.agent.post(api('/assistant/chat')).send(ask('hello'));
      expect(gen).toHaveBeenCalledTimes(1);
    } finally {
      (integrations as { hasGemini: boolean }).hasGemini = false;
    }
  });
});

describe('automatic actions (propose → confirm)', () => {
  it('buyer: proposes a cancel card and cancels only after Confirm', async () => {
    const { orders } = await place(buyer, [{ productId: itemA.productId, variantId: itemA.variantId, qty: 1 }]);
    const number = orders[0]!.number;
    const r = reply(await buyer.agent.post(api('/assistant/chat')).send(ask(`order ${number} cancel kardo`)));
    expect(r.actions).toHaveLength(1);
    expect(r.actions[0]!.input).toEqual({ type: 'cancel_order', number });
    expect((await Order.findOne({ number }).lean())?.status).toBe('placed'); // nothing happened yet

    const other = await makeBuyer();
    expect((await other.agent.post(api('/assistant/action')).send({ action: r.actions[0]!.input })).status).toBe(404);

    const done = await buyer.agent.post(api('/assistant/action')).send({ action: r.actions[0]!.input, voice: r.voice });
    expect(done.status).toBe(200);
    expect(done.body.data.message).toContain('cancel');
    expect((await Order.findOne({ number }).lean())?.status).toBe('cancelled');
  });

  it('buyer cannot run seller/admin actions; guests cannot run any', async () => {
    const order = await Order.findOne({ storeId: sellerA.store._id }).lean();
    expect((await buyer.agent.post(api('/assistant/action')).send({ action: { type: 'confirm_orders', ids: [String(order!._id)] } })).status).toBe(400);
    const { xhr } = await import('../../test/helpers');
    expect((await xhr().post(api('/assistant/action')).send({ action: { type: 'reorder', number: 'SQ-000000-AAAAA' } })).status).toBe(401);
    expect((await buyer.agent.post(api('/admin/assistant/action')).send({ action: { type: 'approve_store', id: String(sellerA.store._id) } })).status).toBe(403);
  });

  it('seller: confirms all new orders of its OWN store; another store cannot touch them', async () => {
    const { orders } = await place(buyer, [{ productId: itemA.productId, variantId: itemA.variantId, qty: 2 }]);
    const id = orders[0]!.id;
    const r = reply(await sellerA.agent.post(api('/seller/assistant/chat')).send(ask('naye orders confirm kardo')));
    const card = r.actions.find((a) => a.input.type === 'confirm_orders');
    expect(card?.input).toMatchObject({ type: 'confirm_orders' });
    expect((card!.input as { ids: string[] }).ids).toContain(id);

    const stolen = await sellerB.agent.post(api('/seller/assistant/action')).send({ action: card!.input });
    expect(stolen.status).toBe(200);
    expect(stolen.body.data.ok).toBe(false);
    expect((await Order.findById(id).lean())?.status).toBe('placed');

    const viewer = await addStaff(sellerA.store._id, 'MARKETING'); // no orders.manage
    expect((await viewer.agent.post(api('/seller/assistant/action')).send({ action: card!.input })).status).toBe(403);

    const ok = await sellerA.agent.post(api('/seller/assistant/action')).send({ action: card!.input, voice: 'rur' });
    expect(ok.body.data.ok).toBe(true);
    expect(ok.body.data.message).toContain('Ho gaya');
    expect((await Order.findById(id).lean())?.status).toBe('confirmed');
  });

  it('seller: low stock and summary from live data', async () => {
    await Product.updateOne({ _id: itemA.productId }, { $set: { 'variants.0.stock': 1 } });
    const low = reply(await sellerA.agent.post(api('/seller/assistant/chat')).send(ask('kya khatam ho raha hai stock mein?')));
    expect(low.text).toContain(itemA.product.title);
    expect(low.text).not.toContain('Max');
    const sum = reply(await sellerA.agent.post(api('/seller/assistant/chat')).send(ask('aaj ka summary batao')));
    expect(sum.text).toContain('Smart A');
  });

  it('admin: proposes approvals for pending stores and approves on Confirm', async () => {
    const pending = await Store.create({ ownerId: sellerA.owner._id, name: 'Pending Bazaar', slug: `pending-bazaar-${Date.now() % 10000}`, status: 'pending', address: { city: 'Multan' } });
    const admin = await staffAgent('ADMIN');
    const r = reply(await admin.agent.post(api('/admin/assistant/chat')).send(ask('what is pending for review?')));
    const card = r.actions.find((a) => a.input.type === 'approve_store' && a.input.id === String(pending._id));
    expect(card).toBeTruthy();
    const support = await staffAgent('SUPPORT'); // can view stores, cannot manage
    expect((await support.agent.post(api('/admin/assistant/action')).send({ action: card!.input })).status).toBe(403);
    const ok = await admin.agent.post(api('/admin/assistant/action')).send({ action: card!.input });
    expect(ok.status).toBe(200);
    expect((await Store.findById(pending._id).lean())?.status).toBe('approved');
  });
});
