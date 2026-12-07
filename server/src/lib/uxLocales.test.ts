import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const dir = resolve(__dirname, '../../../client/src/i18n/locales/ux');
const load = (l: string) => JSON.parse(readFileSync(resolve(dir, `${l}.json`), 'utf8')) as Record<string, unknown>;
const keys = (o: unknown, p = ''): string[] =>
  o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => keys(v, p ? `${p}.${k}` : k)) : [p];

describe('UX copy exists in every language (Norman: conceptual model)', () => {
  it('glossary + multi-store shipment notice have en/ur/ar keys', () => {
    const en = keys(load('en')).filter((k) => k.startsWith('glossary.') || k === 'shipments');
    expect(en.length).toBeGreaterThanOrEqual(16);
    for (const l of ['ur', 'ar']) {
      const have = new Set(keys(load(l)));
      expect(en.filter((k) => !have.has(k))).toEqual([]);
    }
  });
  it('the shipment notice interpolates the number of stores', () => {
    for (const l of ['en', 'ur', 'ar']) expect(String(load(l).shipments)).toContain('{{count}}');
  });
});
