import { KNOWLEDGE_TOPICS, type HelpFaqDTO, type KnowledgeTopic } from '@souqly/shared';
import {
  ChevronDown,
  CircleHelp,
  LifeBuoy,
  Mail,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  Undo2,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { useHelpFaqs } from '@/api/assistant';
import { useFlag } from '@/api/config';
import { linkifyPaths } from '@/components/assistant/linkify';
import { Glossary } from '@/components/help/Glossary';
import { Seo } from '@/components/layout/Seo';
import { Breadcrumbs, Button, Container, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useAssistantUi } from '@/stores/assistant';

const TOPIC_ICON: Record<KnowledgeTopic, LucideIcon> = {
  orders: Package,
  delivery: Truck,
  returns: Undo2,
  payments: Wallet,
  account: ShieldCheck,
  selling: Store,
  other: CircleHelp,
};

type Side = 'shop' | 'sell';
const forSide = (f: HelpFaqDTO, side: Side) => (side === 'sell' ? f.audience !== 'buyer' && (f.audience === 'seller' || f.topic === 'selling' || f.topic === 'account') : f.audience !== 'seller' && f.topic !== 'selling');
const norm = (s: string) => s.toLowerCase();

/**
 * Help Center: searchable answers by topic. Powered by the same knowledge base the Souqly Assistant uses,
 * so one edit at /admin/assistant updates both. When nothing matches, the question goes to the assistant.
 */
export default function HelpPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const side: Side = params.get('for') === 'sellers' ? 'sell' : 'shop';
  const [q, setQ] = useState('');
  const [topic, setTopic] = useState<KnowledgeTopic | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const faqs = useHelpFaqs();
  const assistantOn = useFlag('aiAssistant');
  const ask = useAssistantUi((s) => s.ask);

  const sideFaqs = useMemo(() => (faqs.data ?? []).filter((f) => forSide(f, side)), [faqs.data, side]);
  const topics = useMemo(() => KNOWLEDGE_TOPICS.filter((tp) => sideFaqs.some((f) => f.topic === tp)), [sideFaqs]);
  const shown = useMemo(() => {
    const words = norm(q).split(/\s+/).filter((w) => w.length > 1);
    return sideFaqs.filter((f) => (!topic || f.topic === topic) && words.every((w) => norm(`${f.question} ${f.answer}`).includes(w)));
  }, [sideFaqs, q, topic]);
  const popular = sideFaqs.slice(0, 4);

  const setSide = (s: Side) => {
    setTopic(null);
    setOpenId(null);
    setParams(s === 'sell' ? { for: 'sellers' } : {}, { replace: true });
  };

  return (
    <>
      <Seo title={t('help.title')} description={t('help.subtitle')} />

      {/* Hero: one clear purpose, search first */}
      <section className="relative overflow-hidden border-b border-border bg-[#0B3D3A] text-white">
        <div className="pointer-events-none absolute -end-24 -top-24 size-72 rounded-full bg-accent/25 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-32 -start-16 size-80 rounded-full bg-[#2A827C]/30 blur-3xl" aria-hidden />
        <Container className="relative py-10 sm:py-14">
          <Breadcrumbs items={[{ label: t('nav.home'), to: '/' }, { label: t('help.title') }]} className="[&_[aria-current=page]]:text-white [&_a:hover]:text-white [&_a]:text-white/80 [&_ol]:text-white/70 [&_svg]:text-white/50" />
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">{t('help.heading')}</h1>
          <p className="mt-3 max-w-2xl text-white/80 sm:text-lg">{t('help.subtitle')}</p>

          <div role="tablist" aria-label={t('help.audience')} className="mt-6 inline-flex rounded-pill bg-white/10 p-1 backdrop-blur">
            {(['shop', 'sell'] as const).map((s) => (
              <button
                key={s}
                role="tab"
                type="button"
                aria-selected={side === s}
                onClick={() => setSide(s)}
                className={cn('min-h-10 rounded-pill px-5 text-sm font-semibold transition-colors', side === s ? 'bg-white text-primary-900 shadow' : 'text-white/85 hover:text-white')}
              >
                {t(`help.side.${s}`)}
              </button>
            ))}
          </div>

          <label className="relative mt-4 block max-w-2xl">
            <span className="sr-only">{t('help.search')}</span>
            <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-fg-muted" aria-hidden />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('help.search')}
              className="h-14 w-full rounded-lg border-0 bg-white pe-12 ps-12 text-base text-fg shadow-pop outline-none ring-accent placeholder:text-fg-subtle focus-visible:ring-4"
            />
            {q && (
              <button type="button" onClick={() => setQ('')} aria-label={t('help.clear')} className="absolute end-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-fg-muted hover:bg-surface-2">
                <X className="size-4" />
              </button>
            )}
          </label>

          {!!popular.length && !q && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-white/70">{t('help.popular')}</span>
              {popular.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setTopic(null);
                    setOpenId(f.id);
                    document.getElementById(`faq-${f.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className="rounded-pill bg-white/10 px-3 py-1.5 text-white hover:bg-white/20"
                >
                  {f.question}
                </button>
              ))}
            </div>
          )}
        </Container>
      </section>

      <Container className="grid gap-10 py-10 sm:py-14 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          {/* Topics */}
          {faqs.isPending ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-24 rounded-lg" />
              ))}
            </div>
          ) : (
            !!topics.length && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {topics.map((tp) => {
                  const Icon = TOPIC_ICON[tp];
                  const count = sideFaqs.filter((f) => f.topic === tp).length;
                  const active = topic === tp;
                  return (
                    <button
                      key={tp}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTopic(active ? null : tp)}
                      className={cn(
                        'group flex min-h-24 flex-col items-start justify-between rounded-lg border p-4 text-start shadow-card transition-all duration-150 ease-souq hover:-translate-y-0.5 motion-reduce:transform-none',
                        active ? 'border-primary bg-primary-50' : 'border-border bg-surface hover:border-primary/50',
                      )}
                    >
                      <span className={cn('grid size-10 place-items-center rounded-md', active ? 'bg-primary text-primary-fg' : 'bg-primary-50 text-primary-700')}>
                        <Icon className="size-5" />
                      </span>
                      <span className="mt-3 font-bold text-fg">{t(`help.topics.${tp}`)}</span>
                      <span className="text-xs text-fg-muted">{t('help.articles', { count })}</span>
                    </button>
                  );
                })}
              </div>
            )
          )}

          {/* Answers */}
          <div className="mt-8 flex items-baseline justify-between gap-3">
            <h2 className="text-xl font-bold text-fg">{topic ? t(`help.topics.${topic}`) : q ? t('help.results') : t('help.faqTitle')}</h2>
            {(topic || q) && (
              <button type="button" onClick={() => (setTopic(null), setQ(''))} className="text-sm font-semibold text-primary-700 hover:underline">
                {t('help.showAll')}
              </button>
            )}
          </div>

          {faqs.error ? (
            <ErrorState error={faqs.error} onRetry={() => void faqs.refetch()} className="mt-4" />
          ) : faqs.isPending ? (
            <div className="mt-4 space-y-2">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-14 rounded-lg" />
              ))}
            </div>
          ) : !shown.length ? (
            <EmptyState
              className="mt-4"
              icon={<CircleHelp />}
              title={t('help.noResults')}
              description={assistantOn ? t('help.noResultsAsk') : t('help.noResultsTicket')}
              action={
                assistantOn ? (
                  <Button onClick={() => ask(q || '')}>
                    <Sparkles className="size-4" /> {t('help.askThis')}
                  </Button>
                ) : (
                  <Button to="/account/support/new">{t('help.openTicket')}</Button>
                )
              }
            />
          ) : (
            <ul className="mt-4 divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface shadow-card">
              {shown.map((f) => {
                const open = openId === f.id;
                const Icon = TOPIC_ICON[f.topic];
                return (
                  <li key={f.id} id={`faq-${f.id}`}>
                    <h3>
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={`faq-a-${f.id}`}
                        onClick={() => setOpenId(open ? null : f.id)}
                        className="flex w-full items-center gap-3 px-5 py-4 text-start font-semibold text-fg hover:bg-surface-2"
                      >
                        <Icon className="size-4 shrink-0 text-primary-700" aria-hidden />
                        <span className="flex-1">{f.question}</span>
                        <ChevronDown className={cn('size-4 shrink-0 text-fg-muted transition-transform duration-250', open && 'rotate-180')} aria-hidden />
                      </button>
                    </h3>
                    <div id={`faq-a-${f.id}`} hidden={!open} className="px-5 pb-5 ps-12 text-sm leading-relaxed text-fg-muted">
                      <p className="whitespace-pre-wrap">{linkifyPaths(f.answer)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {!topic && !q && <Glossary />}
        </div>

        {/* Still need help? */}
        <aside className="space-y-3 lg:sticky lg:top-24 lg:self-start">
          {assistantOn && (
            <div className="rounded-lg bg-gradient-to-br from-[#0E5E5A] to-[#08302E] p-5 text-white shadow-pop">
              <Sparkles className="size-6 text-accent" aria-hidden />
              <h3 className="mt-3 text-lg font-bold">{t('help.askTitle')}</h3>
              <p className="mt-1 text-sm text-white/80">{t('help.askBody')}</p>
              <Button variant="accent" size="sm" className="mt-4" onClick={() => ask(q)}>
                {t('help.askCta')}
              </Button>
            </div>
          )}
          <div className="rounded-lg border border-border bg-surface p-5">
            <LifeBuoy className="size-6 text-primary-700" aria-hidden />
            <h3 className="mt-3 font-bold text-fg">{t('help.ticketTitle')}</h3>
            <p className="mt-1 text-sm text-fg-muted">{t('help.ticketBody')}</p>
            <Button to="/account/support/new" size="sm" variant="outline" className="mt-3">
              {t('help.openTicket')}
            </Button>
          </div>
          <div className="rounded-lg border border-border bg-surface p-5">
            <Mail className="size-6 text-primary-700" aria-hidden />
            <h3 className="mt-3 font-bold text-fg">{t('help.emailTitle')}</h3>
            <a href="mailto:support@souqly.pk" className="link latin mt-1 inline-block text-sm">
              support@souqly.pk
            </a>
          </div>
          {side === 'shop' && (
            <div className="rounded-lg border border-accent-100 bg-accent-50 p-5">
              <Store className="size-6 text-accent-700" aria-hidden />
              <h3 className="mt-3 font-bold text-fg">{t('help.sellTitle')}</h3>
              <p className="mt-1 text-sm text-fg-muted">{t('help.sellBody')}</p>
              <Button to="/sell" size="sm" variant="outline" className="mt-3">
                {t('help.sellCta')}
              </Button>
            </div>
          )}
        </aside>
      </Container>
    </>
  );
}
