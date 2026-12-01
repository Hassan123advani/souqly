import { z } from 'zod';

/**
 * Souqly Assistant (AI chat helper for buyers, sellers and admins). The conversation is stateless on the
 * server: the client sends the recent turns with every message (bounded below).
 */
export const ASSISTANT_SCOPES = ['buyer', 'seller', 'admin'] as const;
export type AssistantScope = (typeof ASSISTANT_SCOPES)[number];

export const ASSISTANT_MAX_TURNS = 16;
export const ASSISTANT_MAX_CHARS = 1500;

export const assistantChatSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().trim().min(1).max(ASSISTANT_MAX_CHARS) }))
    .min(1)
    .max(ASSISTANT_MAX_TURNS)
    .refine((m) => m[m.length - 1]?.role === 'user', 'The last message must be from the user'),
  /** UI language, so the assistant answers in it (it still mirrors the user's own language, e.g. Roman Urdu). */
  locale: z.enum(['en', 'ur', 'ar']).default('en'),
  /** Current page path (helps answers like "how do I do this here?"). Never trusted for access control. */
  page: z.string().trim().max(200).optional(),
});
export type AssistantChatInput = z.infer<typeof assistantChatSchema>;

/** A button the assistant offers under its answer: an in-app link (always a relative path). */
export type AssistantLink = { label: string; href: string };
/** A compact product card the assistant can show. Price in minor units. */
export type AssistantProduct = { slug: string; title: string; image: string; price: number; ratingAvg: number; store: string };

/**
 * Work the assistant offers to do. Nothing runs until the user taps Confirm, which calls the scope's
 * `/assistant/action` endpoint; the server re-checks ownership and permissions exactly like the normal API.
 */
export const ASSISTANT_ACTION_TYPES = ['cancel_order', 'reorder', 'confirm_orders', 'pack_orders', 'approve_store', 'approve_product'] as const;
export type AssistantActionType = (typeof ASSISTANT_ACTION_TYPES)[number];

const oid = z.string().regex(/^[a-f0-9]{24}$/i);
export const assistantActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('cancel_order'), number: z.string().trim().min(3).max(40) }).strict(),
  z.object({ type: z.literal('reorder'), number: z.string().trim().min(3).max(40) }).strict(),
  z.object({ type: z.literal('confirm_orders'), ids: z.array(oid).min(1).max(50) }).strict(),
  z.object({ type: z.literal('pack_orders'), ids: z.array(oid).min(1).max(50) }).strict(),
  z.object({ type: z.literal('approve_store'), id: oid }).strict(),
  z.object({ type: z.literal('approve_product'), id: oid }).strict(),
]);
export type AssistantActionInput = z.infer<typeof assistantActionSchema>;

/** Reply voice: English, Roman Urdu or Urdu script (Arabic UI uses English). */
export const ASSISTANT_VOICES = ['en', 'rur', 'ur'] as const;
export type AssistantVoice = (typeof ASSISTANT_VOICES)[number];
export const assistantActionBodySchema = z.object({ action: assistantActionSchema, voice: z.enum(ASSISTANT_VOICES).default('en') }).strict();

/** A proposed action: `input` is sent back as-is on Confirm; `title`/`detail` describe it to the user. */
export type AssistantAction = { key: string; title: string; detail: string; danger?: boolean; input: AssistantActionInput };
export type AssistantActionResult = { ok: boolean; message: string; link?: AssistantLink };

export type AssistantReply = {
  text: string;
  links: AssistantLink[];
  products: AssistantProduct[];
  actions: AssistantAction[];
  /** `ai` = Gemini answered; `smart` = the built-in keyword engine (no AI key / AI unavailable). */
  engine: 'ai' | 'smart';
  /** Voice the reply used; sent back with a confirmed action so the result message matches. */
  voice: AssistantVoice;
  /** Id of the logged exchange, for 👍/👎 feedback. */
  exchangeId: string;
};

export const assistantFeedbackSchema = z.object({ helpful: z.boolean() });

// ---- admin: knowledge base ("teach the assistant") ----
export const KNOWLEDGE_AUDIENCES = ['all', ...ASSISTANT_SCOPES] as const;
export type KnowledgeAudience = (typeof KNOWLEDGE_AUDIENCES)[number];

/** Help Center sections (the same answers power the assistant and /help). */
export const KNOWLEDGE_TOPICS = ['orders', 'delivery', 'returns', 'payments', 'account', 'selling', 'other'] as const;
export type KnowledgeTopic = (typeof KNOWLEDGE_TOPICS)[number];

export const knowledgeInputSchema = z.object({
  question: z.string().trim().min(3).max(300),
  answer: z.string().trim().min(3).max(3000),
  audience: z.enum(KNOWLEDGE_AUDIENCES).default('all'),
  topic: z.enum(KNOWLEDGE_TOPICS).default('other'),
  active: z.boolean().default(true),
});
export type KnowledgeInput = z.infer<typeof knowledgeInputSchema>;
export const knowledgeUpdateSchema = knowledgeInputSchema.partial();

export type KnowledgeDTO = KnowledgeInput & { id: string; hits: number; createdAt: string; updatedAt: string };

/** Public Help Center entry (GET /help/faqs). */
export type HelpFaqDTO = { id: string; question: string; answer: string; topic: KnowledgeTopic; audience: KnowledgeAudience };

/** Questions the assistant could not answer, grouped, for the admin to teach. */
export type AssistantGapDTO = { id: string; question: string; scope: AssistantScope; count: number; lastAt: string };

export type AssistantStatsDTO = { exchanges7d: number; helpful7d: number; notHelpful7d: number; openGaps: number; knowledge: number };
