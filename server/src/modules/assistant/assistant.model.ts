import { ASSISTANT_SCOPES, KNOWLEDGE_AUDIENCES, KNOWLEDGE_TOPICS, type AssistantScope, type KnowledgeAudience, type KnowledgeTopic } from '@souqly/shared';
import { Schema, model, type Types } from 'mongoose';

/** Admin-written answers the assistant uses first ("teach the assistant"). Live the moment they are saved. */
export interface IAssistantKnowledge {
  question: string;
  answer: string;
  audience: KnowledgeAudience;
  topic: KnowledgeTopic;
  active: boolean;
  hits: number;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
const knowledgeSchema = new Schema<IAssistantKnowledge>(
  {
    question: { type: String, required: true, trim: true, maxlength: 300 },
    answer: { type: String, required: true, trim: true, maxlength: 3000 },
    audience: { type: String, enum: KNOWLEDGE_AUDIENCES, default: 'all' },
    topic: { type: String, enum: KNOWLEDGE_TOPICS, default: 'other' },
    active: { type: Boolean, default: true },
    hits: { type: Number, default: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);
knowledgeSchema.index({ question: 'text', answer: 'text' }, { weights: { question: 5, answer: 1 }, name: 'knowledge_text' });
knowledgeSchema.index({ active: 1, audience: 1 });
export const AssistantKnowledge = model<IAssistantKnowledge>('AssistantKnowledge', knowledgeSchema);

/** Questions the assistant could not answer, de-duplicated by normalized text, for the admin to teach. */
export interface IAssistantGap {
  key: string;
  question: string;
  scope: AssistantScope;
  count: number;
  resolved: boolean;
  lastAt: Date;
}
const gapSchema = new Schema<IAssistantGap>(
  {
    key: { type: String, required: true },
    question: { type: String, required: true, maxlength: 300 },
    scope: { type: String, enum: ASSISTANT_SCOPES, required: true },
    count: { type: Number, default: 1 },
    resolved: { type: Boolean, default: false },
    lastAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true },
);
gapSchema.index({ scope: 1, key: 1 }, { unique: true });
gapSchema.index({ resolved: 1, count: -1 });
export const AssistantGap = model<IAssistantGap>('AssistantGap', gapSchema);

/** One question/answer pair (for feedback and stats). Expires after 90 days. Holds no tool data. */
export interface IAssistantExchange {
  userId?: Types.ObjectId | null;
  scope: AssistantScope;
  question: string;
  answer: string;
  tools: string[];
  helpful?: boolean | null;
  createdAt: Date;
}
const exchangeSchema = new Schema<IAssistantExchange>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    scope: { type: String, enum: ASSISTANT_SCOPES, required: true },
    question: { type: String, maxlength: 1500 },
    answer: { type: String, maxlength: 4000 },
    tools: { type: [String], default: [] },
    helpful: { type: Boolean, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
exchangeSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 86_400 });
exchangeSchema.index({ scope: 1, createdAt: -1 });
export const AssistantExchange = model<IAssistantExchange>('AssistantExchange', exchangeSchema);
