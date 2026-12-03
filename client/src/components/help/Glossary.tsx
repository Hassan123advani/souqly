import { useTranslation } from 'react-i18next';

const TERMS = ['store', 'seller', 'mall', 'plan', 'commission', 'payout', 'invoice'] as const;

/** Norman: conceptual model. One place that defines the words Souqly uses for money and shops. */
export function Glossary() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="glossary-h" className="mt-10">
      <h2 id="glossary-h" className="text-xl font-bold text-fg">
        {t('ux.glossary.title')}
      </h2>
      <p className="mt-1 text-sm text-fg-muted">{t('ux.glossary.subtitle')}</p>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        {TERMS.map((k) => (
          <div key={k} className="rounded-lg border border-border bg-surface p-4">
            <dt className="font-bold text-fg">{t(`ux.glossary.terms.${k}.name`)}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-fg-muted">{t(`ux.glossary.terms.${k}.text`)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
