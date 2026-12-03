import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye } from 'lucide-react';
import type { ProductCard as ProductCardData } from '@souqly/shared';
import { Modal, Price } from '@/components/ui';
import { compactNumber } from '@/lib/catalog';
import { CardHeart } from '@/components/wishlist/WishlistHeart';
import { ProductImage } from './ProductImage';
import { cardPricing } from './ProductCard';

/**
 * "Quick view" pill on a product card (desktop hover / keyboard focus) that opens a light preview.
 * Variants and cart actions need the full product, so the modal links to the detail page for those.
 */
export function QuickView({ product: p }: { product: ProductCardData }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { price, compareAt } = cardPricing(p);
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label={t('quickView.aria', { title: p.title })}
        className="absolute inset-x-2 bottom-2 z-10 hidden items-center justify-center gap-1.5 rounded-pill bg-surface/95 px-3 py-1.5 text-xs font-bold text-fg opacity-0 shadow-pop backdrop-blur transition duration-250 ease-souq hover:bg-surface focus-visible:opacity-100 group-hover:opacity-100 md:flex"
      >
        <Eye className="size-3.5" aria-hidden />
        {t('quickView.button')}
      </button>
      {open && (
        <Modal open onOpenChange={setOpen} title={t('quickView.button')} size="lg">
          <div className="grid gap-5 pb-5 sm:grid-cols-2">
            <ProductImage src={p.image} alt={p.title} fit="contain" className="aspect-square rounded-lg border border-border" eager />
            <div className="flex min-w-0 flex-col gap-3">
              <h3 className="text-base font-semibold leading-snug text-fg">{p.title}</h3>
              <Price amount={price} compareAt={compareAt} size="lg" showDiscount />
              {p.ratingCount > 0 && (
                <p className="text-sm text-fg-muted">
                  <span className="latin font-semibold text-fg">{p.ratingAvg.toFixed(1)}</span> ★ ({compactNumber(p.ratingCount)})
                  {p.soldCount > 0 && <> · {t('product.sold', { n: compactNumber(p.soldCount) })}</>}
                </p>
              )}
              <p className="text-sm text-fg-subtle">{p.store.name}</p>
              <div className="mt-auto flex items-center gap-2">
                <Link
                  to={`/p/${p.slug}`}
                  onClick={() => setOpen(false)}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-md bg-primary px-4 text-sm font-bold text-primary-fg hover:bg-primary-700"
                >
                  {t('quickView.details')}
                </Link>
                <CardHeart productId={p.id} />
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
