import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';

export const SUPPORTED = ['en', 'ur', 'ar'] as const;

type Dict = Record<string, unknown>;

/**
 * Feature locale files live in `locales/<area>/<lang>.json` and are deep-merged into the base
 * dictionaries, so parallel feature work never edits the same JSON file.
 */
function deepMerge(target: Dict, src: Dict): Dict {
  for (const [k, v] of Object.entries(src)) {
    const cur = target[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && cur && typeof cur === 'object' && !Array.isArray(cur)) {
      deepMerge(cur as Dict, v as Dict);
    } else {
      target[k] = v;
    }
  }
  return target;
}

const baseEn: Dict = en as Dict;
// English ships in the main bundle (it is the fallback). Urdu and Arabic are separate lazy chunks
// that only download when the visitor actually uses that language.
const areaEn = import.meta.glob<Dict>('./locales/*/en.json', { eager: true, import: 'default' });
for (const dict of Object.values(areaEn)) deepMerge(baseEn, dict);

const lazyBase = import.meta.glob<Dict>('./locales/{ur,ar}.json', { import: 'default' });
const lazyAreas = import.meta.glob<Dict>('./locales/*/{ur,ar}.json', { import: 'default' });
const loaded = new Set<string>(['en']);

async function loadLanguage(lang: string): Promise<void> {
  if (loaded.has(lang) || (lang !== 'ur' && lang !== 'ar')) return;
  const suffix = `/${lang}.json`;
  const loaders = [...Object.entries(lazyBase), ...Object.entries(lazyAreas)].filter(([f]) => f.endsWith(suffix));
  // Base dictionary first, then feature files on top (same merge order as before).
  loaders.sort(([a], [b]) => a.split('/').length - b.split('/').length);
  const parts = await Promise.all(loaders.map(([, load]) => load()));
  const dict: Dict = {};
  for (const part of parts) deepMerge(dict, structuredClone(part));
  i18n.addResourceBundle(lang, 'translation', dict, true, true);
  loaded.add(lang);
}

/** Switch the UI language, downloading its dictionary first when needed. */
export async function setI18nLanguage(lang: string): Promise<void> {
  await loadLanguage(lang);
  if (i18n.language !== lang) await i18n.changeLanguage(lang);
}

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { en: { translation: baseEn } },
    fallbackLng: 'en',
    supportedLngs: SUPPORTED,
    nonExplicitSupportedLngs: true,
    // index.html sets <html lang> from the persisted UI store before React boots,
    // so the html tag is the source of truth; the browser language is the fallback.
    detection: { order: ['htmlTag', 'navigator'], caches: [] },
    interpolation: { escapeValue: false },
    returnNull: false,
  });

/** Resolves once the starting language's dictionary is ready (instant for English). */
export const i18nReady: Promise<void> = loadLanguage(i18n.language?.slice(0, 2)).then(() => {
  if (i18n.language && i18n.language.slice(0, 2) !== 'en') return void i18n.changeLanguage(i18n.language.slice(0, 2));
});

export default i18n;
