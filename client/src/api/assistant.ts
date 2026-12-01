import type { AssistantActionInput, AssistantActionResult, AssistantGapDTO, HelpFaqDTO, AssistantReply, AssistantVoice, AssistantScope, AssistantStatsDTO, KnowledgeDTO, KnowledgeInput } from '@souqly/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useActiveStore } from '@/stores/activeStore';
import { del, get, patch, post } from './client';
import { cfg } from './seller';

export type AssistantTurn = { role: 'user' | 'assistant'; text: string };

const CHAT_URL: Record<AssistantScope, string> = { buyer: '/assistant/chat', seller: '/seller/assistant/chat', admin: '/admin/assistant/chat' };

/** Sends the conversation (last turns only) and returns the assistant's reply. */
export function useAssistantChat(scope: AssistantScope) {
  const sid = useActiveStore((s) => s.storeId);
  return useMutation({
    mutationFn: (input: { messages: AssistantTurn[]; locale: string; page: string }) =>
      post<AssistantReply>(CHAT_URL[scope], input, scope === 'seller' ? cfg(sid ?? undefined) : undefined),
  });
}

const ACTION_URL: Record<AssistantScope, string> = { buyer: '/assistant/action', seller: '/seller/assistant/action', admin: '/admin/assistant/action' };

/** Runs an action card after the user taps Confirm; refreshes every cached query (orders, stores...). */
export function useAssistantAction(scope: AssistantScope) {
  const sid = useActiveStore((s) => s.storeId);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { action: AssistantActionInput; voice: AssistantVoice }) =>
      post<AssistantActionResult>(ACTION_URL[scope], body, scope === 'seller' ? cfg(sid ?? undefined) : undefined),
    onSuccess: () => void qc.invalidateQueries(),
  });
}

export function useAssistantFeedback() {
  return useMutation({ mutationFn: ({ id, helpful }: { id: string; helpful: boolean }) => post(`/assistant/feedback/${id}`, { helpful }) });
}

/** Public Help Center answers (same knowledge base as the assistant). */
export const useHelpFaqs = () => useQuery({ queryKey: ['help', 'faqs'], queryFn: () => get<HelpFaqDTO[]>('/help/faqs'), staleTime: 5 * 60_000 });

// ---- admin: teach the assistant ----
const kKey = ['admin', 'assistant'] as const;
export const useKnowledge = () => useQuery({ queryKey: [...kKey, 'knowledge'], queryFn: () => get<KnowledgeDTO[]>('/admin/assistant/knowledge') });
export const useAssistantGaps = () => useQuery({ queryKey: [...kKey, 'gaps'], queryFn: () => get<AssistantGapDTO[]>('/admin/assistant/gaps') });
export const useAssistantStats = () => useQuery({ queryKey: [...kKey, 'stats'], queryFn: () => get<AssistantStatsDTO>('/admin/assistant/stats') });

export function useKnowledgeMutations() {
  const qc = useQueryClient();
  const done = () => Promise.all([qc.invalidateQueries({ queryKey: kKey }), qc.invalidateQueries({ queryKey: ['help'] })]);
  return {
    create: useMutation({ mutationFn: (b: KnowledgeInput & { gapId?: string }) => post<KnowledgeDTO>('/admin/assistant/knowledge', b), onSuccess: done }),
    update: useMutation({ mutationFn: ({ id, ...b }: Partial<KnowledgeInput> & { id: string }) => patch<KnowledgeDTO>(`/admin/assistant/knowledge/${id}`, b), onSuccess: done }),
    remove: useMutation({ mutationFn: (id: string) => del(`/admin/assistant/knowledge/${id}`), onSuccess: done }),
    dismissGap: useMutation({ mutationFn: (id: string) => post(`/admin/assistant/gaps/${id}/dismiss`), onSuccess: done }),
  };
}
