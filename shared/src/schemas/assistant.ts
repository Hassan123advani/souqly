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

export type AssistantReply = {
  text: string;
  links: AssistantLink[];
  products: AssistantProduct[];
  /** Id of the logged exchange, for 👍/👎 feedback. */
  exchangeId: string;
};

export const assistantFeedbackSchema = z.object({ helpful: z.boolean() });

// ---- admin: knowledge base ("teach the assistant") ----
export const KNOWLEDGE_AUDIENCES = ['all', ...ASSISTANT_SCOPES] as const;
export type KnowledgeAudience = (typeof KNOWLEDGE_AUDIENCES)[number];

export const knowledgeInputSchema = z.object({
  question: z.string().trim().min(3).max(300),
  answer: z.string().trim().min(3).max(3000),
  audience: z.enum(KNOWLEDGE_AUDIENCES).default('all'),
  active: z.boolean().default(true),
});
export type KnowledgeInput = z.infer<typeof knowledgeInputSchema>;
export const knowledgeUpdateSchema = knowledgeInputSchema.partial();

export type KnowledgeDTO = KnowledgeInput & { id: string; hits: number; createdAt: string; updatedAt: string };

/** Questions the assistant could not answer, grouped, for the admin to teach. */
export type AssistantGapDTO = { id: string; question: string; scope: AssistantScope; count: number; lastAt: string };

export type AssistantStatsDTO = { exchanges7d: number; helpful7d: number; notHelpful7d: number; openGaps: number; knowledge: number };
