import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShoppingCart } from 'lucide-react';
import { allCartItems, useServerCart } from '@/api/cart';
import { CountBadge, IconButton, Sheet } from '@/components/ui';
import { ProductImage } from '@/components/product/ProductImage';
import { money } from '@/lib/format';
import { useCart } from '@/stores/cart';

type Line = { key: string; slug: string; title: string; image?: string; price: number; qty: number };

/** Header cart icon that opens a slide-over preview of the cart (guest or signed-in) instead of leaving the page. */
export function MiniCart() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const count = useCart((s) => s.count);
  const mode = useCart((s) => s.mode);
  const guestItems = useCart((s) => s.items);
  const server = useServerCart(open && mode === 'server');

  const lines: Line[] =
    mode === 'server'
      ? server.data
        ? allCartItems(server.data).map((i) => ({ key: i.id, slug: i.slug, title: i.title, image: i.image, price: i.price, qty: i.qty }))
        : []
      : guestItems.map((i) => ({ key: `${i.productId}:${i.variantId}`, slug: i.snapshot.slug, title: i.snapshot.title, image: i.snapshot.image, price: i.snapshot.price, qty: i.qty }));
  const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <>
      <span className="relative hidden md:inline-flex">
        <IconButton label={t('nav.cartCount', { count })} onClick={() => setOpen(true)}>
          <ShoppingCart className="size-[18px]" />
        </IconButton>
        <CountBadge count={count} />
      </span>
      <Sheet open={open} onOpenChange={setOpen} title={t('miniCart.title')}>
        {lines.length === 0 ? (
          <p className="p-6 text-center text-sm text-fg-muted">{server.isPending && mode === 'server' ? '…' : t('miniCart.empty')}</p>
        ) : (
          <div className="flex min-h-full flex-col">
            <ul className="flex-1 divide-y divide-border px-4">
              {lines.map((l) => (
                <li key={l.key} className="flex gap-3 py-3">
                  <Link to={`/p/${l.slug}`} onClick={() => setOpen(false)} className="w-16 shrink-0">
                    <ProductImage src={l.image} alt="" fit="contain" className="aspect-square rounded-md border border-border" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link to={`/p/${l.slug}`} onClick={() => setOpen(false)} className="line-clamp-2 text-sm font-medium text-fg hover:underline">
                      {l.title}
                    </Link>
                    <p className="mt-1 text-xs text-fg-muted">
                      {t('miniCart.qty', { n: l.qty })} · <span className="font-semibold text-fg">{money(l.price * l.qty)}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="sticky bottom-0 space-y-3 border-t border-border bg-surface p-4">
              <p className="flex items-center justify-between text-sm">
                <span className="text-fg-muted">{t('miniCart.subtotal')}</span>
                <span className="text-base font-bold text-fg">{money(subtotal)}</span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => go('/cart')} className="h-11 rounded-md border border-border-strong text-sm font-bold text-fg hover:bg-surface-2">
                  {t('miniCart.view')}
                </button>
                <button type="button" onClick={() => go('/checkout')} className="h-11 rounded-md bg-primary text-sm font-bold text-primary-fg hover:bg-primary-700">
                  {t('miniCart.checkout')}
                </button>
              </div>
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}
