import * as Dialog from '@radix-ui/react-dialog';
import { CornerDownLeft, Search, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useFlag } from '@/api/config';
import { cn } from '@/lib/cn';
import { useAssistantUi } from '@/stores/assistant';

export type PaletteItem = { to: string; label: string; group?: string; icon: ComponentType<{ className?: string }> };

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

/** Every query word must appear in the label or group ("bill inv" finds "Billing › Invoices"). */
function matches(item: PaletteItem, q: string) {
  const hay = norm(`${item.label} ${item.group ?? ''}`);
  return norm(q)
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

export const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * Quick jump (Ctrl/⌘ K): type a few letters to open any page of the Seller Center / Admin panel, or send
 * the text to the Souqly Assistant. "Search everywhere" from the owner's website guide.
 */
export function CommandPalette({ open, onOpenChange, items }: { open: boolean; onOpenChange: (o: boolean) => void; items: PaletteItem[] }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  const assistant = useFlag('aiAssistant');
  const ask = useAssistantUi((s) => s.ask);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => (q.trim() ? items.filter((i) => matches(i, q)) : items).slice(0, 12), [items, q]);
  const showAsk = assistant && q.trim().length > 2;
  const total = results.length + (showAsk ? 1 : 0);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
    }
  }, [open]);
  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const choose = (idx: number) => {
    onOpenChange(false);
    if (idx < results.length) nav(results[idx]!.to);
    else if (showAsk) ask(q);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-ink-950/45 backdrop-blur-[2px] animate-fade-in" />
        <Dialog.Content
          className="fixed inset-x-3 top-[12vh] z-[70] mx-auto max-w-xl overflow-hidden rounded-xl border border-border bg-surface shadow-pop animate-zoom-in focus:outline-none"
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => (total ? (a + 1) % total : 0));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => (total ? (a - 1 + total) % total : 0));
            } else if (e.key === 'Enter' && total) {
              e.preventDefault();
              choose(active);
            }
          }}
        >
          <Dialog.Title className="sr-only">{t('palette.title')}</Dialog.Title>
          <Dialog.Description className="sr-only">{t('palette.hint')}</Dialog.Description>
          <div className="flex items-center gap-3 border-b border-border px-4">
            <Search className="size-5 shrink-0 text-fg-muted" aria-hidden />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('palette.placeholder')}
              aria-label={t('palette.placeholder')}
              role="combobox"
              aria-expanded
              aria-controls="palette-list"
              aria-activedescendant={total ? `palette-${active}` : undefined}
              className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-fg-subtle"
            />
            <kbd className="hidden rounded border border-border px-1.5 py-0.5 text-[11px] font-semibold text-fg-muted sm:inline">Esc</kbd>
          </div>
          <ul id="palette-list" ref={listRef} role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
            {results.map((item, i) => {
              const Icon = item.icon;
              return (
                <li key={item.to} id={`palette-${i}`} data-idx={i} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onMouseMove={() => setActive(i)}
                    onClick={() => choose(i)}
                    className={cn('flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-start text-sm', i === active ? 'bg-primary-50 text-primary-900' : 'text-fg')}
                  >
                    <Icon className="size-4 shrink-0 text-fg-muted" />
                    <span className="flex-1 truncate font-medium">{item.label}</span>
                    {item.group && <span className="truncate text-xs text-fg-subtle">{item.group}</span>}
                    {i === active && <CornerDownLeft className="size-3.5 shrink-0 text-fg-muted rtl:-scale-x-100" aria-hidden />}
                  </button>
                </li>
              );
            })}
            {showAsk && (
              <li id={`palette-${results.length}`} data-idx={results.length} role="option" aria-selected={active === results.length}>
                <button
                  type="button"
                  onMouseMove={() => setActive(results.length)}
                  onClick={() => choose(results.length)}
                  className={cn('flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-start text-sm', active === results.length ? 'bg-accent-50 text-fg' : 'text-fg')}
                >
                  <Sparkles className="size-4 shrink-0 text-accent-700" />
                  <span className="flex-1 truncate">
                    {t('palette.ask')} <strong className="font-semibold">“{q.trim()}”</strong>
                  </span>
                </button>
              </li>
            )}
            {!total && <li className="px-3 py-8 text-center text-sm text-fg-muted">{t('palette.empty')}</li>}
          </ul>
          <div className="flex items-center gap-4 border-t border-border bg-surface-2 px-4 py-2 text-[11px] text-fg-muted">
            <span>↑↓ {t('palette.move')}</span>
            <span>↵ {t('palette.open')}</span>
            <span className="ms-auto">{isMac() ? '⌘' : 'Ctrl'} K</span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Opens the palette on Ctrl/⌘+K (and "/" when focus is not in a field). */
export function usePaletteShortcut(setOpen: (fn: (o: boolean) => boolean) => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName));
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setOpen(() => true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);
}
