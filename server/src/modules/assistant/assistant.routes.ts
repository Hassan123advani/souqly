import {
  PERMISSIONS,
  assistantActionBodySchema,
  assistantChatSchema,
  assistantFeedbackSchema,
  knowledgeInputSchema,
  knowledgeUpdateSchema,
  objectIdSchema,
  type AssistantActionInput,
  type AssistantChatInput,
  type AssistantVoice,
  type HelpFaqDTO,
  type AssistantGapDTO,
  type AssistantScope,
  type AssistantStatsDTO,
  type KnowledgeDTO,
} from '@souqly/shared';
import { Router, type RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { Types } from 'mongoose';
import { z } from 'zod';
import { isTest } from '../../config/env';
import { notFound } from '../../lib/AppError';
import { asyncHandler } from '../../lib/asyncHandler';
import { optionalAuth, requireAuth } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permissions';
import { sharedStore } from '../../middleware/rateLimit';
import { storeContext } from '../../middleware/storeContext';
import { validate } from '../../middleware/validate';
import { can } from '../admin/common';
import { audit } from '../audit/audit.service';
import { AssistantExchange, AssistantGap, AssistantKnowledge, type IAssistantKnowledge } from './assistant.model';
import { clearKnowledgeCache } from './assistant.rules';
import { chat, ensureStarterKnowledge, rate, runAction } from './assistant.service';

export const assistantRouter = Router();

/** 20 messages / 10 min per user (or IP for guests): each message can cost several model calls. */
const chatLimit = rateLimit({
  windowMs: 10 * 60_000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => isTest && process.env.TEST_RATE_LIMIT !== '1',
  keyGenerator: (req) => `assistant|${req.user?.id ?? req.ip ?? 'unknown'}`,
  handler: (_req, res) => {
    res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'You are sending messages too fast. Please wait a few minutes.' } });
  },
  ...sharedStore('assistant'),
});

const chatHandler = (scope: AssistantScope): RequestHandler =>
  asyncHandler(async (req, res) => {
    res.json({ data: await chat(req, scope, req.body as AssistantChatInput) });
  });
const body = validate({ body: assistantChatSchema });

assistantRouter.post('/assistant/chat', optionalAuth, chatLimit, body, chatHandler('buyer'));
assistantRouter.post('/seller/assistant/chat', requireAuth, storeContext, requirePermission(PERMISSIONS.STORE_DASHBOARD), chatLimit, body, chatHandler('seller'));
assistantRouter.post('/admin/assistant/chat', ...can(PERMISSIONS.ADMIN_DASHBOARD), chatLimit, body, chatHandler('admin'));

/** Confirmed action cards. Same guards as each area's chat; the services re-check ownership/permissions. */
const actionHandler = (scope: AssistantScope): RequestHandler =>
  asyncHandler(async (req, res) => {
    const { action, voice } = req.body as { action: AssistantActionInput; voice: AssistantVoice };
    res.json({ data: await runAction(req, scope, action, voice) });
  });
const actionBody = validate({ body: assistantActionBodySchema });
assistantRouter.post('/assistant/action', requireAuth, chatLimit, actionBody, actionHandler('buyer'));
assistantRouter.post('/seller/assistant/action', requireAuth, storeContext, chatLimit, actionBody, actionHandler('seller'));
assistantRouter.post('/admin/assistant/action', ...can(PERMISSIONS.ADMIN_DASHBOARD), chatLimit, actionBody, actionHandler('admin'));

assistantRouter.post(
  '/assistant/feedback/:id',
  optionalAuth,
  chatLimit,
  validate({ params: z.object({ id: objectIdSchema }), body: assistantFeedbackSchema }),
  asyncHandler(async (req, res) => {
    await rate(req, req.params.id!, (req.body as { helpful: boolean }).helpful);
    res.json({ data: { ok: true } });
  }),
);

// ---- public Help Center: the same answers the assistant uses (admin-only entries excluded) ----
assistantRouter.get(
  '/help/faqs',
  asyncHandler(async (_req, res) => {
    await ensureStarterKnowledge();
    const rows = await AssistantKnowledge.find({ active: true, audience: { $in: ['all', 'buyer', 'seller'] } })
      .sort({ hits: -1, createdAt: 1 })
      .limit(300)
      .lean();
    const data: HelpFaqDTO[] = rows.map((k) => ({ id: String(k._id), question: k.question, answer: k.answer, topic: k.topic ?? 'other', audience: k.audience }));
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({ data });
  }),
);

// ---- admin: teach the assistant ----
const MANAGE = can(PERMISSIONS.ADMIN_CMS_MANAGE);
const idParams = validate({ params: z.object({ id: objectIdSchema }) });

const toDTO = (k: IAssistantKnowledge & { _id: Types.ObjectId }): KnowledgeDTO => ({
  id: String(k._id),
  question: k.question,
  answer: k.answer,
  audience: k.audience,
  topic: k.topic ?? 'other',
  active: k.active,
  hits: k.hits,
  createdAt: k.createdAt.toISOString(),
  updatedAt: k.updatedAt.toISOString(),
});

assistantRouter.get(
  '/admin/assistant/knowledge',
  ...MANAGE,
  asyncHandler(async (_req, res) => {
    const rows = await AssistantKnowledge.find().sort({ updatedAt: -1 }).limit(500).lean();
    res.json({ data: rows.map(toDTO) });
  }),
);

assistantRouter.post(
  '/admin/assistant/knowledge',
  ...MANAGE,
  validate({ body: knowledgeInputSchema.extend({ gapId: objectIdSchema.optional() }) }),
  asyncHandler(async (req, res) => {
    const { question, answer, audience, topic, active, gapId } = req.body as z.infer<typeof knowledgeInputSchema> & { gapId?: string };
    const k = await AssistantKnowledge.create({ question, answer, audience, topic, active, createdBy: new Types.ObjectId(req.user!.id) });
    clearKnowledgeCache();
    await audit({ action: 'admin.assistant_knowledge_created', targetType: 'AssistantKnowledge', targetId: k._id, meta: { question, audience }, req });
    if (gapId) await AssistantGap.updateOne({ _id: new Types.ObjectId(gapId) }, { $set: { resolved: true } });
    res.status(201).json({ data: toDTO(k.toObject()) });
  }),
);

assistantRouter.patch(
  '/admin/assistant/knowledge/:id',
  ...MANAGE,
  idParams,
  validate({ body: knowledgeUpdateSchema }),
  asyncHandler(async (req, res) => {
    const b = req.body as z.infer<typeof knowledgeUpdateSchema>;
    const set: Record<string, unknown> = {};
    for (const f of ['question', 'answer', 'audience', 'topic', 'active'] as const) if (b[f] !== undefined) set[f] = b[f];
    const before = await AssistantKnowledge.findById(req.params.id).lean();
    const k = await AssistantKnowledge.findByIdAndUpdate(req.params.id, { $set: set }, { new: true }).lean();
    if (!k) throw notFound('Entry');
    clearKnowledgeCache();
    await audit({ action: 'admin.assistant_knowledge_updated', targetType: 'AssistantKnowledge', targetId: k._id, meta: { before: { question: before?.question, answer: before?.answer, active: before?.active }, changed: Object.keys(set) }, req });
    res.json({ data: toDTO(k) });
  }),
);

assistantRouter.delete(
  '/admin/assistant/knowledge/:id',
  ...MANAGE,
  idParams,
  asyncHandler(async (req, res) => {
    const doc = await AssistantKnowledge.findOneAndDelete({ _id: new Types.ObjectId(req.params.id) }).lean();
    if (!doc) throw notFound('Entry');
    clearKnowledgeCache();
    await audit({ action: 'admin.assistant_knowledge_deleted', targetType: 'AssistantKnowledge', targetId: doc._id, meta: { question: doc.question, answer: doc.answer }, req });
    res.json({ data: { ok: true } });
  }),
);

assistantRouter.get(
  '/admin/assistant/gaps',
  ...MANAGE,
  asyncHandler(async (_req, res) => {
    const rows = await AssistantGap.find({ resolved: false }).sort({ count: -1, lastAt: -1 }).limit(100).lean();
    const data: AssistantGapDTO[] = rows.map((g) => ({ id: String(g._id), question: g.question, scope: g.scope, count: g.count, lastAt: g.lastAt.toISOString() }));
    res.json({ data });
  }),
);

assistantRouter.post(
  '/admin/assistant/gaps/:id/dismiss',
  ...MANAGE,
  idParams,
  asyncHandler(async (req, res) => {
    await AssistantGap.updateOne({ _id: new Types.ObjectId(req.params.id) }, { $set: { resolved: true } });
    res.json({ data: { ok: true } });
  }),
);

assistantRouter.get(
  '/admin/assistant/stats',
  ...MANAGE,
  asyncHandler(async (_req, res) => {
    const since = new Date(Date.now() - 7 * 86_400_000);
    const [exchanges7d, helpful7d, notHelpful7d, openGaps, knowledge] = await Promise.all([
      AssistantExchange.countDocuments({ createdAt: { $gte: since } }),
      AssistantExchange.countDocuments({ createdAt: { $gte: since }, helpful: true }),
      AssistantExchange.countDocuments({ createdAt: { $gte: since }, helpful: false }),
      AssistantGap.countDocuments({ resolved: false }),
      AssistantKnowledge.countDocuments({ active: true }),
    ]);
    const data: AssistantStatsDTO = { exchanges7d, helpful7d, notHelpful7d, openGaps, knowledge };
    res.json({ data });
  }),
);
