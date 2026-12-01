import { KNOWLEDGE_AUDIENCES, KNOWLEDGE_TOPICS, knowledgeInputSchema, type AssistantGapDTO, type KnowledgeAudience, type KnowledgeDTO, type KnowledgeTopic } from '@souqly/shared';
import { BookOpenCheck, MessageCircleQuestion, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useAssistantGaps, useAssistantStats, useKnowledge, useKnowledgeMutations } from '@/api/assistant';
import { getErrorMessage } from '@/api/client';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { PageHeader } from '@/components/admin/PageHeader';
import { Badge, Button, Card, EmptyState, ErrorState, FormField, Input, Modal, Select, Skeleton, Switch, Textarea } from '@/components/ui';

type Draft = { id?: string; gapId?: string; question: string; answer: string; audience: KnowledgeAudience; topic: KnowledgeTopic; active: boolean };
const blank: Draft = { question: '', answer: '', audience: 'all', topic: 'other', active: true };

/** Admin: the assistant's knowledge base + the questions it could not answer ("teach the assistant"). */
export default function AssistantAdminPage() {
  const { t } = useTranslation();
  const knowledge = useKnowledge();
  const gaps = useAssistantGaps();
  const stats = useAssistantStats();
  const m = useKnowledgeMutations();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<KnowledgeDTO | null>(null);

  const fail = (e: unknown) => toast.error(getErrorMessage(e));
  const audienceOptions = KNOWLEDGE_AUDIENCES.map((a) => ({ value: a, label: t(`assistant.admin.audiences.${a}`) }));
  const topicOptions = KNOWLEDGE_TOPICS.map((tp) => ({ value: tp, label: t(`help.topics.${tp}`) }));

  function save() {
    if (!draft) return;
    const parsed = knowledgeInputSchema.safeParse(draft);
    if (!parsed.success) return setError(`${parsed.error.issues[0]?.path.join('.')}: ${parsed.error.issues[0]?.message}`);
    const ok = () => (toast.success(t('assistant.admin.saved')), setDraft(null), setError(null));
    if (draft.id) m.update.mutate({ id: draft.id, ...parsed.data }, { onSuccess: ok, onError: fail });
    else m.create.mutate({ ...parsed.data, ...(draft.gapId ? { gapId: draft.gapId } : {}) }, { onSuccess: ok, onError: fail });
  }

  const answerGap = (g: AssistantGapDTO) => setDraft({ ...blank, question: g.question, gapId: g.id, audience: g.scope });

  return (
    <div>
      <PageHeader
        title={t('assistant.admin.title')}
        description={t('assistant.admin.intro')}
        actions={
          <Button onClick={() => setDraft({ ...blank })}>
            <Plus className="size-4" /> {t('assistant.admin.add')}
          </Button>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {(['exchanges', 'helpful', 'notHelpful', 'gaps', 'knowledge'] as const).map((k) => {
          const v = stats.data && { exchanges: stats.data.exchanges7d, helpful: stats.data.helpful7d, notHelpful: stats.data.notHelpful7d, gaps: stats.data.openGaps, knowledge: stats.data.knowledge }[k];
          return (
            <Card key={k} className="p-4">
              <p className="text-xs text-fg-muted">{t(`assistant.admin.stats.${k}`)}</p>
              {stats.isPending ? <Skeleton className="mt-1 h-7 w-12" /> : <p className="text-2xl font-extrabold">{v ?? '–'}</p>}
            </Card>
          );
        })}
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-bold">{t('assistant.admin.gaps')}</h2>
        {gaps.error ? (
          <ErrorState error={gaps.error} onRetry={() => void gaps.refetch()} compact />
        ) : gaps.isPending ? (
          <Skeleton className="h-24" />
        ) : !gaps.data.length ? (
          <EmptyState compact icon={<MessageCircleQuestion />} title={t('assistant.admin.gapsEmpty')} />
        ) : (
          <ul className="space-y-2">
            {gaps.data.map((g) => (
              <li key={g.id}>
                <Card className="flex flex-wrap items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="font-medium">{g.question}</p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-fg-muted">
                      <Badge>{t(`assistant.admin.audiences.${g.scope}`)}</Badge>
                      {t('assistant.admin.asked', { count: g.count })}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => answerGap(g)}>
                      {t('assistant.admin.answerThis')}
                    </Button>
                    <Button size="sm" variant="ghost" loading={m.dismissGap.isPending && m.dismissGap.variables === g.id} onClick={() => m.dismissGap.mutate(g.id, { onError: fail })}>
                      {t('assistant.admin.dismiss')}
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">{t('assistant.admin.knowledge')}</h2>
        {knowledge.error ? (
          <ErrorState error={knowledge.error} onRetry={() => void knowledge.refetch()} />
        ) : knowledge.isPending ? (
          <Skeleton className="h-40" />
        ) : !knowledge.data.length ? (
          <EmptyState
            icon={<BookOpenCheck />}
            title={t('assistant.admin.knowledgeEmpty')}
            action={<Button onClick={() => setDraft({ ...blank })}>{t('assistant.admin.add')}</Button>}
          />
        ) : (
          <ul className="space-y-2">
            {knowledge.data.map((k) => (
              <li key={k.id}>
                <Card className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold">{k.question}</p>
                      <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-fg-muted">{k.answer}</p>
                      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
                        <Badge>{t(`assistant.admin.audiences.${k.audience}`)}</Badge>
                        <Badge tone="info">{t(`help.topics.${k.topic}`)}</Badge>
                        {!k.active && <Badge tone="warning">{t('assistant.admin.active')}: ✕</Badge>}
                        {t('assistant.admin.hits', { count: k.hits })}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button size="sm" variant="ghost" aria-label={t('assistant.admin.edit')} onClick={() => setDraft({ id: k.id, question: k.question, answer: k.answer, audience: k.audience, topic: k.topic, active: k.active })}>
                        <Pencil className="size-4" />
                      </Button>
                      <Button size="sm" variant="ghost" aria-label={t('common.delete')} onClick={() => setToDelete(k)}>
                        <Trash2 className="size-4 text-danger" />
                      </Button>
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal
        open={!!draft}
        onOpenChange={(o) => !o && (setDraft(null), setError(null))}
        title={draft?.id ? t('assistant.admin.edit') : t('assistant.admin.add')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDraft(null)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={save} loading={m.create.isPending || m.update.isPending}>
              {t('common.saveChanges')}
            </Button>
          </>
        }
      >
        {draft && (
          <div className="space-y-4">
            <FormField label={t('assistant.admin.question')} required>
              <Input value={draft.question} maxLength={300} onChange={(e) => setDraft({ ...draft, question: e.target.value })} />
            </FormField>
            <FormField label={t('assistant.admin.answer')} required>
              <Textarea rows={6} value={draft.answer} maxLength={3000} onChange={(e) => setDraft({ ...draft, answer: e.target.value })} />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('assistant.admin.audience')}>
                <Select value={draft.audience} onValueChange={(v) => setDraft({ ...draft, audience: v as KnowledgeAudience })} options={audienceOptions} />
              </FormField>
              <FormField label={t('assistant.admin.topic')} hint={t('assistant.admin.topicHint')}>
                <Select value={draft.topic} onValueChange={(v) => setDraft({ ...draft, topic: v as KnowledgeTopic })} options={topicOptions} />
              </FormField>
            </div>
            <Switch label={t('assistant.admin.active')} checked={draft.active} onCheckedChange={(v) => setDraft({ ...draft, active: v })} />
            {error && <p className="text-sm text-danger">{error}</p>}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={t('assistant.admin.confirmDelete')}
        description={toDelete?.question}
        confirmLabel={t('common.delete')}
        tone="danger"
        loading={m.remove.isPending}
        onConfirm={() => toDelete && m.remove.mutate(toDelete.id, { onSuccess: () => (toast.success(t('assistant.admin.deleted')), setToDelete(null)), onError: fail })}
      />
    </div>
  );
}
