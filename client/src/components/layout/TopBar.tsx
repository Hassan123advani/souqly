import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LifeBuoy, Store, Truck } from 'lucide-react';

/** Slim desktop strip above the header: delivery promise plus quick links (language/login live in the header). */
export function TopBar() {
  const { t } = useTranslation();
  return (
    <div className="hidden border-b border-white/10 bg-[rgb(var(--header-bg))] text-xs text-white/75 md:block [.dark_&]:border-border [.dark_&]:bg-surface-2 [.dark_&]:text-fg-muted">
      <div className="mx-auto flex h-8 w-full max-w-[1320px] items-center justify-between px-4">
        <span className="inline-flex items-center gap-1.5">
          <Truck className="size-3.5 text-accent" aria-hidden />
          {t('topBar.delivery')}
        </span>
        <nav className="flex items-center gap-4" aria-label={t('topBar.sell')}>
          <Link to="/help" className="inline-flex items-center gap-1.5 hover:text-white">
            <LifeBuoy className="size-3.5" aria-hidden />
            {t('topBar.help')}
          </Link>
          <Link to="/sell" className="inline-flex items-center gap-1.5 font-semibold text-accent hover:underline">
            <Store className="size-3.5" aria-hidden />
            {t('topBar.sell')}
          </Link>
        </nav>
      </div>
    </div>
  );
}
