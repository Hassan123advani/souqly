import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { integrations } from '../../config/env';
import { api, signupAgent, xhr } from '../../test/helpers';
import { staffAgent } from '../../test/billingFixtures';
import { makeCategoryTree, makeProduct } from '../../test/catalogFixtures';
import { invalidateStoreIndex } from '../catalog/catalog.service';
import { clearSettingsCache, setSetting } from '../settings/settings.service';
import { Store } from '../stores/store.model';
import { StoreMember } from '../stores/storeMember.model';
import { User } from '../users/user.model';
import { AuditLog } from '../audit/auditLog.model';
import { AssistantExchange, AssistantGap, AssistantKnowledge } from './assistant.model';
import { resetGeminiCooldown } from './assistant.service';
import { generate, GeminiUnavailableError, type GeminiContent } from './gemini.client';

vi.mock('./gemini.client', async (orig) => ({ ...(await orig<typeof import('./gemini.client')>()), generate: vi.fn() }));
const gen = vi.mocked(generate);

const call = (name: string, args: Record<string, unknown> = {}): GeminiContent => ({ role: 'model', parts: [{ functionCall: { name, args } }] });
const say = (text: string): GeminiContent => ({ role: 'model', parts: [{ text }] });
const ask = (text: string) => ({ messages: [{ role: 'user', text }] });
/** The functionResponse the service sent back to the model for the n-th generate call. */
const toolResult = (n: number) => {
  const contents = gen.mock.calls[n]![0].contents;
  const last = contents[contents.length - 1]!;
  return (last.parts[0] as unknown as { functionResponse: { response: { result: Record<string, unknown> } } }).functionResponse.response.result;
};

const original = integrations.hasGemini;
let sellerA: Awaited<ReturnType<typeof signupAgent>>;
let sellerB: Awaited<ReturnType<typeof signupAgent>>;

beforeAll(async () => {
  (integrations as { hasGemini: boolean }).hasGemini = true;
  const { sub } = await makeCategoryTree();
  [sellerA, sellerB] = await Promise.all([signupAgent({ name: 'Seller A' }), signupAgent({ name: 'Seller B' })]);
  const [ua, ub] = await Promise.all([User.findOne({ email: sellerA.email }), User.findOne({ email: sellerB.email })]);
  const storeA = await Store.create({ ownerId: ua!._id, name: 'Assist A', slug: 'assist-a', status: 'approved' });
  const storeB = await Store.create({ ownerId: ub!._id, name: 'Assist B', slug: 'assist-b', status: 'approved' });
  await StoreMember.create([
    { storeId: storeA._id, userId: ua!._id, role: 'OWNER' },
    { storeId: storeB._id, userId: ub!._id, role: 'OWNER' },
  ]);
  await makeProduct({ storeId: storeA._id, category: sub, title: 'Terracotta Clay Pot', price: 150_000, stock: 2 });
  await makeProduct({ storeId: storeB._id, category: sub, title: 'Brass Table Lamp', price: 450_000, stock: 50 });
  invalidateStoreIndex();
});
afterAll(() => {
  (integrations as { hasGemini: boolean }).hasGemini = original;
});
beforeEach(async () => {
  gen.mockReset();
  resetGeminiCooldown();
  await setSetting('featureFlags', { aiAssistant: true });
  clearSettingsCache();
});

describe('Souqly Assistant: buyer', () => {
  it('searches real products through a tool and returns product cards + links', async () => {
    gen.mockResolvedValueOnce(call('search_products', { query: 'clay pot' })).mockResolvedValueOnce(say('I found a Terracotta Clay Pot for Rs 1,500.'));
    const res = await signupAgent().then((s) => s.agent.post(api('/assistant/chat')).send(ask('clay pot chahiye')));
    expect(res.status).toBe(200);
    expect(res.body.data.text).toContain('Clay Pot');
    expect(res.body.data.products[0]).toMatchObject({ title: 'Terracotta Clay Pot', price: 150_000, store: 'Assist A' });
    expect(res.body.data.links[0].href).toBe('/search?q=clay%20pot');
    expect(toolResult(1)).toMatchObject({ count: 1 });
    expect(await AssistantExchange.countDocuments({ _id: res.body.data.exchangeId, tools: 'search_products' })).toBe(1);
  });

  it('works for guests but never offers account tools to them', async () => {
    gen.mockResolvedValueOnce(say('Please log in to see your orders.'));
    const res = await xhr().post(api('/assistant/chat')).send(ask('where is my order?'));
    expect(res.status).toBe(200);
    const names = gen.mock.calls[0]![0].tools.map((t) => t.name);
    expect(names).toContain('search_products');
    expect(names).not.toContain('my_orders');
    expect(names).not.toContain('store_overview');
  });

  it('only sees the caller\'s own orders, whatever number the model asks for', async () => {
    const other = await signupAgent();
    gen.mockResolvedValueOnce(call('order_details', { orderNumber: 'SQ-NOT-MINE' })).mockResolvedValueOnce(say('I could not find that order.'));
    await other.agent.post(api('/assistant/chat')).send(ask('status of SQ-NOT-MINE'));
    expect(toolResult(1)).toEqual({ error: 'No order with that number on this account' });
  });

  it('uses the admin knowledge base and logs unanswered questions for the admin', async () => {
    await AssistantKnowledge.create({ question: 'How many days do I have to return an item?', answer: 'You can return most items within 7 days of delivery.', audience: 'all' });
    gen
      .mockResolvedValueOnce(call('search_help', { query: 'return days' }))
      .mockResolvedValueOnce(call('report_unanswered', { question: 'Do you deliver to Gilgit?' }))
      .mockResolvedValueOnce(say('Returns: 7 days. I am not sure about Gilgit yet.'));
    const s = await signupAgent();
    await s.agent.post(api('/assistant/chat')).send(ask('return kitne din mein? aur Gilgit delivery?'));
    expect(JSON.stringify(toolResult(1))).toContain('7 days');
    expect(await AssistantGap.findOne({ key: 'do you deliver to gilgit' }).lean()).toMatchObject({ count: 1, scope: 'buyer', resolved: false });
  });

  it('rejects model-invented tools from another scope', async () => {
    gen.mockResolvedValueOnce(call('platform_overview')).mockResolvedValueOnce(say('ok'));
    const s = await signupAgent();
    await s.agent.post(api('/assistant/chat')).send(ask('show admin numbers'));
    expect(toolResult(1)).toEqual({ error: 'Unknown tool platform_overview' });
  });

  it('falls back to the smart engine when Gemini fails, returns 503 when the flag is off, and validates the body', async () => {
    const s = await signupAgent();
    gen.mockRejectedValueOnce(new GeminiUnavailableError('Gemini API 403', 403));
    const failed = await s.agent.post(api('/assistant/chat')).send(ask('hi'));
    expect(failed.status).toBe(200);
    expect(failed.body.data.engine).toBe('smart');
    expect(JSON.stringify(failed.body)).not.toContain('403');

    expect((await s.agent.post(api('/assistant/chat')).send({ messages: [{ role: 'assistant', text: 'hi' }] })).status).toBe(400);
    expect((await s.agent.post(api('/assistant/chat')).send(ask('x'.repeat(2000)))).status).toBe(400);

    await setSetting('featureFlags', { aiAssistant: false });
    clearSettingsCache();
    expect((await s.agent.post(api('/assistant/chat')).send(ask('hi'))).status).toBe(503);
    expect(gen).toHaveBeenCalledTimes(1);
  });

  it('lets the asker rate an answer once', async () => {
    gen.mockResolvedValueOnce(say('Hello!'));
    const s = await signupAgent();
    const { exchangeId } = (await s.agent.post(api('/assistant/chat')).send(ask('hi'))).body.data;
    const stranger = await signupAgent();
    await stranger.agent.post(api(`/assistant/feedback/${exchangeId}`)).send({ helpful: false });
    expect((await AssistantExchange.findById(exchangeId).lean())?.helpful).toBeNull();
    await s.agent.post(api(`/assistant/feedback/${exchangeId}`)).send({ helpful: true });
    await s.agent.post(api(`/assistant/feedback/${exchangeId}`)).send({ helpful: false });
    expect((await AssistantExchange.findById(exchangeId).lean())?.helpful).toBe(true);
  });
});

describe('Souqly Assistant: seller (tenant isolation)', () => {
  it('reads only the seller\'s own store data', async () => {
    gen.mockResolvedValueOnce(call('low_stock')).mockResolvedValueOnce(say('Clay pot is low.'));
    const res = await sellerA.agent.post(api('/seller/assistant/chat')).send(ask('kya khatam ho raha hai?'));
    expect(res.status).toBe(200);
    const result = JSON.stringify(toolResult(1));
    expect(result).toContain('Terracotta Clay Pot');
    expect(result).not.toContain('Brass');

    gen.mockResolvedValueOnce(call('store_overview')).mockResolvedValueOnce(say('ok'));
    await sellerB.agent.post(api('/seller/assistant/chat')).send(ask('summary'));
    expect(toolResult(3)).toMatchObject({ store: 'Assist B' });
  });

  it('hides tools the staff member has no permission for', async () => {
    const staff = await signupAgent({ name: 'Products clerk' });
    const u = await User.findOne({ email: staff.email });
    const storeA = await Store.findOne({ slug: 'assist-a' }).lean();
    await StoreMember.create({ storeId: storeA!._id, userId: u!._id, role: 'INVENTORY' });
    gen.mockResolvedValueOnce(call('store_orders')).mockResolvedValueOnce(say('ok'));
    const res = await staff.agent.post(api('/seller/assistant/chat')).send(ask('orders?'));
    expect(res.status).toBe(200);
    expect(gen.mock.calls[0]![0].tools.map((t) => t.name)).not.toContain('store_orders');
    expect(toolResult(1)).toEqual({ error: 'Unknown tool store_orders' });
  });

  it('cannot select another store and requires a store', async () => {
    const storeA = await Store.findOne({ slug: 'assist-a' }).lean();
    expect((await sellerB.agent.post(api('/seller/assistant/chat')).set('x-store-id', String(storeA!._id)).send(ask('hi'))).status).toBe(403);
    const buyer = await signupAgent();
    expect((await buyer.agent.post(api('/seller/assistant/chat')).send(ask('hi'))).status).toBeGreaterThanOrEqual(400);
    expect(gen).not.toHaveBeenCalled();
  });
});

describe('Souqly Assistant: admin', () => {
  it('admin chat is staff-only; knowledge CRUD and gaps work', async () => {
    const buyer = await signupAgent();
    expect((await buyer.agent.post(api('/admin/assistant/chat')).send(ask('hi'))).status).toBe(403);
    expect((await buyer.agent.get(api('/admin/assistant/knowledge'))).status).toBe(403);

    const admin = await staffAgent('ADMIN');
    gen.mockResolvedValueOnce(call('platform_overview')).mockResolvedValueOnce(say('2 stores waiting.'));
    expect((await admin.agent.post(api('/admin/assistant/chat')).send(ask('aaj kya pending hai?'))).status).toBe(200);
    expect(toolResult(1)).toHaveProperty('waiting');

    const gap = await AssistantGap.create({ key: 'gift wrap', question: 'Gift wrap?', scope: 'buyer' });
    const created = await admin.agent.post(api('/admin/assistant/knowledge')).send({ question: 'Do you offer gift wrap?', answer: 'Some stores do; check the product page.', gapId: String(gap._id) });
    expect(created.status).toBe(201);
    expect((await AssistantGap.findById(gap._id).lean())?.resolved).toBe(true);
    expect(await AuditLog.countDocuments({ action: 'admin.assistant_knowledge_created', targetId: created.body.data.id })).toBe(1);
    const id = created.body.data.id;
    expect((await admin.agent.patch(api(`/admin/assistant/knowledge/${id}`)).send({ active: false, hits: 999 })).body.data).toMatchObject({ active: false, hits: 0 });
    expect((await admin.agent.get(api('/admin/assistant/stats'))).body.data).toHaveProperty('knowledge');
    expect((await admin.agent.delete(api(`/admin/assistant/knowledge/${id}`))).status).toBe(200);
  });
});

describe('Help Center FAQs', () => {
  it('serves active buyer/seller answers publicly with topics, never admin-only or inactive ones', async () => {
    await AssistantKnowledge.create([
      { question: 'Public delivery question?', answer: 'Public delivery answer.', audience: 'buyer', topic: 'delivery' },
      { question: 'Admin only secret procedure?', answer: 'Internal.', audience: 'admin', topic: 'other' },
      { question: 'Hidden draft question?', answer: 'Draft.', audience: 'all', active: false },
    ]);
    const { xhr } = await import('../../test/helpers');
    const res = await xhr().get(api('/help/faqs'));
    expect(res.status).toBe(200);
    const qs = (res.body.data as { question: string; topic: string }[]).map((f) => f.question);
    expect(qs).toContain('Public delivery question?');
    expect(qs).not.toContain('Admin only secret procedure?');
    expect(qs).not.toContain('Hidden draft question?');
    expect((res.body.data as { question: string; topic: string }[]).find((f) => f.question === 'Public delivery question?')?.topic).toBe('delivery');
    expect(qs).toContain('How can I track my order?'); // starter answers are synced in
  });
});
