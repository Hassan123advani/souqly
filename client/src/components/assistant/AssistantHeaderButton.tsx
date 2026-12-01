import { Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useFlag } from '@/api/config';
import { IconButton } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useAssistantUi } from '@/stores/assistant';

/**
 * Small-screen entry to the Souqly Assistant: a header icon instead of a floating button, so nothing on
 * the page is ever covered (the floating button is desktop-only).
 */
export function AssistantHeaderButton({ className }: { className?: string }) {
  const { t } = useTranslation();
  const enabled = useFlag('aiAssistant');
  const setOpen = useAssistantUi((s) => s.setOpen);
  if (!enabled) return null;
  return (
    <IconButton label={t('assistant.open')} onClick={() => setOpen(true)} className={cn('relative md:hidden', className)}>
      <Sparkles className="size-[18px] text-accent-700" />
      <span className="absolute end-1.5 top-1.5 size-1.5 rounded-full bg-accent motion-safe:animate-pulse" aria-hidden />
    </IconButton>
  );
}
