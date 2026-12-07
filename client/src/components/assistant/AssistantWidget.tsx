import type { AssistantAction, AssistantLink, AssistantProduct, AssistantScope, AssistantVoice } from '@souqly/shared';
import { ASSISTANT_MAX_CHARS, ASSISTANT_MAX_TURNS } from '@souqly/shared';
import { Bot, CheckCircle2, RotateCcw, SendHorizontal, Sparkles, ThumbsDown, ThumbsUp, Zap } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { useAssistantAction, useAssistantChat, useAssistantFeedback, type AssistantTurn } from '@/api/assistant';
import { getErrorCode, getErrorMessage } from '@/api/client';
import { useFlag } from '@/api/config';
import { Button, Price, Sheet } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useAssistantUi } from '@/stores/assistant';
import { useConsent } from '@/stores/consent';
import { linkifyPaths } from './linkify';

type ActionState = 'idle' | 'running' | 'done' | 'failed' | 'dismissed';
type Msg = AssistantTurn & {
  id: string;
  links?: AssistantLink[];
  products?: AssistantProduct[];
  actions?: (AssistantAction & { state?: ActionState })[];
  voice?: AssistantVoice;
  smart?: boolean;
  exchangeId?: string;
  rated?: boolean;
  error?: boolean;
};

const SUGGESTIONS: Record<AssistantScope, string[]> = {
  buyer: ['findGift', 'trackOrder', 'cancelOrder', 'returns', 'cod'],
  seller: ['today', 'confirmAll', 'packAll', 'lowStock', 'addProduct'],
  admin: ['pending', 'today', 'findStore', 'teach'],
};

const storageKey = (scope: AssistantScope) => `souqly-assistant-${scope}`;
const uid = () => Math.random().toString(36).slice(2);

/**
 * Souqly Assistant: floating help button + chat panel. Shown only when the server enables the
 * `aiAssistant` flag. Gemini answers when its key works; otherwise the free built-in smart engine does. The conversation lives in sessionStorage.
 */
export function AssistantWidget({ scope }: { scope: AssistantScope }) {
  const { t, i18n } = useTranslation();
  const enabled = useFlag('aiAssistant');
  // The cookie banner sits in the same corner: show the button once the visitor has answered it.
  const consentPending = useConsent((s) => s.choice === null);
  // Slide the floating button away while the user scrolls down (it would cover content and footer links)
  // and bring it back as soon as they scroll up.
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 12) return;
      setTucked(y > last && y > 240);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const location = useLocation();
  const open = useAssistantUi((s) => s.open);
  const setOpen = useAssistantUi((s) => s.setOpen);
  const pending = useAssistantUi((s) => s.pending);
  const epoch = useAssistantUi((s) => s.epoch);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Msg[]>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey(scope)) ?? '[]') as Msg[];
    } catch {
      return [];
    }
  });
  const chat = useAssistantChat(scope);
  // Another account signed in / signed out: start fresh (shared devices).
  useEffect(() => {
    if (epoch) setMessages([]);
  }, [epoch]);
  const feedback = useAssistantFeedback();
  const action = useAssistantAction(scope);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    sessionStorage.setItem(storageKey(scope), JSON.stringify(messages.slice(-30)));
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, scope, chat.isPending]);

  // Questions sent from elsewhere (e.g. the Ctrl+K palette) are asked as soon as the panel is open.
  useEffect(() => {
    if (!open || !pending || !enabled) return;
    const q = useAssistantUi.getState().takePending();
    if (q) send(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- send is recreated each render; run once per pending question
  }, [open, pending, enabled]);

  if (!enabled) return null;

  const send = (text: string) => {
    const q = text.trim().slice(0, ASSISTANT_MAX_CHARS);
    if (!q || chat.isPending) return;
    const next: Msg[] = [...messages.filter((m) => !m.error), { id: uid(), role: 'user', text: q }];
    setMessages(next);
    setInput('');
    const history = next.slice(-ASSISTANT_MAX_TURNS).map(({ role, text: tx }) => ({ role, text: tx.slice(0, ASSISTANT_MAX_CHARS) }));
    while (history.length && history[0]!.role !== 'user') history.shift();
    chat.mutate(
      { messages: history, locale: i18n.language.slice(0, 2), page: location.pathname },
      {
        onSuccess: (r) =>
          setMessages((m) => [
            ...m,
            { id: uid(), role: 'assistant', text: r.text, links: r.links, products: r.products, actions: r.actions, voice: r.voice, smart: r.engine === 'smart', exchangeId: r.exchangeId },
          ]),
        onError: (err) =>
          setMessages((m) => [
            ...m,
            { id: uid(), role: 'assistant', error: true, text: getErrorCode(err) === 'ASSISTANT_UNAVAILABLE' ? t('assistant.unavailable') : getErrorMessage(err) },
          ]),
      },
    );
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };

  const rate = (m: Msg, helpful: boolean) => {
    if (!m.exchangeId || m.rated) return;
    feedback.mutate({ id: m.exchangeId, helpful });
    setMessages((all) => all.map((x) => (x.id === m.id ? { ...x, rated: true } : x)));
  };

  const setActionState = (msgId: string, key: string, state: ActionState) =>
    setMessages((all) => all.map((x) => (x.id === msgId ? { ...x, actions: x.actions?.map((a) => (a.key === key ? { ...a, state } : a)) } : x)));

  const confirmAction = (m: Msg, a: AssistantAction) => {
    if (action.isPending) return;
    setActionState(m.id, a.key, 'running');
    action.mutate(
      { action: a.input, voice: m.voice ?? 'en' },
      {
        onSuccess: (r) => {
          setActionState(m.id, a.key, r.ok ? 'done' : 'failed');
          setMessages((all) => [...all, { id: uid(), role: 'assistant', text: r.message, links: r.link ? [r.link] : [], error: !r.ok }]);
        },
        onError: (err) => {
          setActionState(m.id, a.key, 'failed');
          setMessages((all) => [...all, { id: uid(), role: 'assistant', error: true, text: getErrorMessage(err) }]);
        },
      },
    );
  };

  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('assistant.open')}
        className={cn(
          'fixed bottom-24 end-8 z-30 hidden h-12 items-center gap-2 rounded-pill bg-primary px-4 font-semibold text-primary-fg shadow-pop transition-all duration-250 ease-souq hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 motion-reduce:transition-none md:flex',
          tucked && 'pointer-events-none translate-y-6 opacity-0',
          // The Help Center has its own large "Ask" card.
          (consentPending || location.pathname === '/help') && 'md:hidden',
        )}
      >
        <Sparkles className="size-5 text-accent" aria-hidden />
        <span className="hidden sm:inline">{t('assistant.button')}</span>
      </button>

      <Sheet open={open} onOpenChange={setOpen} side="end" title={t(`assistant.title.${scope}`)} className="w-[min(100vw,440px)]">
        <div className="flex h-full flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            {messages.length === 0 && (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-lg bg-primary-50 p-4 text-primary-900">
                  <Bot className="mt-0.5 size-6 shrink-0" aria-hidden />
                  <p className="text-sm leading-relaxed">{t(`assistant.welcome.${scope}`)}</p>
                </div>
                <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">{t('assistant.tryAsking')}</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS[scope].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => send(t(`assistant.suggest.${scope}.${k}`))}
                      className="min-h-11 rounded-pill border border-border-strong bg-surface px-4 py-2 text-start text-sm hover:border-primary hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {t(`assistant.suggest.${scope}.${k}`)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} dir="auto" className="ms-10 whitespace-pre-wrap rounded-lg rounded-ee-sm bg-primary px-3.5 py-2.5 text-sm text-primary-fg">
                  {m.text}
                </div>
              ) : (
                <div key={m.id} className="me-6 space-y-2">
                  <div
                    dir="auto"
                    className={cn(
                      'whitespace-pre-wrap rounded-lg rounded-es-sm px-3.5 py-2.5 text-sm leading-relaxed',
                      m.error ? 'border border-danger/40 bg-danger/5 text-fg' : 'bg-surface-2 text-fg',
                    )}
                  >
                    {linkifyPaths(m.text.replace(/\*\*/g, ''), close)}
                  </div>
                  {!!m.products?.length && (
                    <ul className="grid grid-cols-2 gap-2">
                      {m.products.map((p) => (
                        <li key={p.slug}>
                          <Link to={`/p/${p.slug}`} onClick={close} className="block overflow-hidden rounded-md border border-border bg-surface shadow-card hover:border-primary">
                            {p.image && <img src={p.image} alt={p.title} loading="lazy" className="aspect-square w-full object-cover" />}
                            <div className="space-y-0.5 p-2">
                              <p className="line-clamp-2 text-xs font-medium">{p.title}</p>
                              <Price amount={p.price} size="sm" showDiscount={false} />
                              <p className="truncate text-[11px] text-fg-muted">{p.store}</p>
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  {!!m.actions?.length && (
                    <ul className="space-y-2">
                      {m.actions.map((a) => {
                        const state = a.state ?? 'idle';
                        return (
                          <li key={a.key} className={cn('rounded-md border bg-surface p-3 shadow-card', a.danger ? 'border-danger/40' : 'border-primary/40')}>
                            <p dir="auto" className="flex items-center gap-1.5 text-sm font-semibold">
                              <Zap className={cn('size-4 shrink-0', a.danger ? 'text-danger' : 'text-accent')} aria-hidden />
                              {a.title}
                            </p>
                            {a.detail && <p className="mt-0.5 text-xs text-fg-muted">{a.detail}</p>}
                            {state === 'done' ? (
                              <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-success">
                                <CheckCircle2 className="size-4" /> {t('assistant.action.done')}
                              </p>
                            ) : state === 'dismissed' ? (
                              <p className="mt-2 text-xs text-fg-muted">{t('assistant.action.dismissed')}</p>
                            ) : (
                              <div className="mt-2 flex gap-2">
                                <Button
                                  size="sm"
                                  variant={a.danger ? 'danger' : 'primary'}
                                  loading={state === 'running'}
                                  disabled={action.isPending && state !== 'running'}
                                  onClick={() => confirmAction(m, a)}
                                >
                                  {state === 'failed' ? t('assistant.action.retry') : t('assistant.action.confirm')}
                                </Button>
                                <Button size="sm" variant="ghost" disabled={state === 'running'} onClick={() => setActionState(m.id, a.key, 'dismissed')}>
                                  {t('assistant.action.notNow')}
                                </Button>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {!!m.links?.length && (
                    <div className="flex flex-wrap gap-2">
                      {m.links.map((l) => (
                        <Link
                          key={l.href}
                          to={l.href}
                          onClick={close}
                          className="inline-flex min-h-9 items-center rounded-pill bg-primary-50 px-3 text-xs font-semibold text-primary-800 hover:bg-primary-100"
                        >
                          {l.label} →
                        </Link>
                      ))}
                    </div>
                  )}
                  {m.exchangeId && (
                    <div className="flex items-center gap-1 text-fg-muted">
                      {m.smart && (
                        <span className="me-1 rounded-pill bg-surface-2 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">{t('assistant.smartMode')}</span>
                      )}
                      {m.rated ? (
                        <span className="text-xs">{t('assistant.thanks')}</span>
                      ) : (
                        <>
                          <button type="button" onClick={() => rate(m, true)} aria-label={t('assistant.helpful')} className="grid size-8 place-items-center rounded-full hover:bg-surface-2 hover:text-success">
                            <ThumbsUp className="size-4" />
                          </button>
                          <button type="button" onClick={() => rate(m, false)} aria-label={t('assistant.notHelpful')} className="grid size-8 place-items-center rounded-full hover:bg-surface-2 hover:text-danger">
                            <ThumbsDown className="size-4" />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ),
            )}

            {chat.isPending && (
              <div className="me-6 inline-flex items-center gap-1.5 rounded-lg bg-surface-2 px-4 py-3" role="status" aria-label={t('assistant.thinking')}>
                {[0, 150, 300].map((d) => (
                  <span key={d} className="size-2 animate-bounce rounded-full bg-primary motion-reduce:animate-none" style={{ animationDelay: `${d}ms` }} />
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={onSubmit} className="border-t border-border bg-surface p-3">
            <div className="flex items-end gap-2">
              <label htmlFor="assistant-input" className="sr-only">
                {t('assistant.placeholder')}
              </label>
              <textarea
                id="assistant-input"
                ref={inputRef}
                rows={1}
                value={input}
                maxLength={ASSISTANT_MAX_CHARS}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                placeholder={t('assistant.placeholder')}
                className="max-h-32 min-h-11 flex-1 resize-none rounded-md border border-border-strong bg-surface px-3 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
              <button
                type="submit"
                disabled={!input.trim() || chat.isPending}
                aria-label={t('assistant.send')}
                className="grid size-11 shrink-0 place-items-center rounded-md bg-primary text-primary-fg disabled:opacity-40"
              >
                <SendHorizontal className="size-5 rtl:-scale-x-100" />
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-fg-muted">
              <span>{t('assistant.disclaimer')}</span>
              {messages.length > 0 && (
                <button type="button" onClick={() => setMessages([])} className="inline-flex shrink-0 items-center gap-1 font-semibold hover:text-fg">
                  <RotateCcw className="size-3.5" />
                  {t('assistant.newChat')}
                </button>
              )}
            </div>
          </form>
        </div>
      </Sheet>
    </>
  );
}
