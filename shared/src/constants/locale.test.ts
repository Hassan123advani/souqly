import { describe, expect, it } from 'vitest';
import { BASE_CURRENCY, COUNTRIES, CURRENCIES, LANGUAGES } from './locale';
import { FEATURE_FLAGS } from './flags';

describe('locale constants', () => {
  it('marks Urdu and Arabic as right-to-left', () => {
    const dirs = Object.fromEntries(LANGUAGES.map((l) => [l.code, l.dir]));
    expect(dirs).toEqual({ en: 'ltr', ur: 'rtl', ar: 'rtl' });
  });
  it('uses PKR as the base currency', () => expect(CURRENCIES[BASE_CURRENCY].code).toBe('PKR'));
  it('gives every country a known currency and at least one city', () => {
    for (const c of COUNTRIES) {
      expect(c.currency in CURRENCIES).toBe(true);
      expect(c.cities.length).toBeGreaterThan(0);
    }
  });
});

describe('feature flags', () => {
  it('are all booleans', () => {
    for (const v of Object.values(FEATURE_FLAGS)) expect(typeof v).toBe('boolean');
  });
});
