import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useBrands } from '@/api/catalog';
import { Rail } from '@/components/product/Rail';
import { SectionHeader } from '@/components/ui';

/** Featured brands row on the home page (hidden when no brand is featured). */
export function BrandStrip() {
  const { t } = useTranslation();
  const { data } = useBrands(true);
  if (!data?.length) return null;
  return (
    <section className="mt-10 sm:mt-12" aria-labelledby="home-brands">
      <SectionHeader title={<span id="home-brands">{t('brands.title')}</span>} eyebrow={t('brands.eyebrow')} />
      <Rail label={t('brands.title')} itemClassName="w-[34%] sm:w-[22%] md:w-[15%] lg:w-[12%]">
        {data.map((b) => (
          <Link
            key={b.id}
            to={`/brand/${b.slug}`}
            className="group flex h-24 flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-white p-3 text-center shadow-sm transition duration-250 ease-souq hover:-translate-y-0.5 hover:shadow-card"
          >
            {b.logo ? (
              <img src={b.logo} alt="" loading="lazy" decoding="async" className="max-h-10 w-auto object-contain" />
            ) : null}
            <span className="line-clamp-1 text-xs font-semibold text-ink-900">{b.name}</span>
          </Link>
        ))}
      </Rail>
    </section>
  );
}
