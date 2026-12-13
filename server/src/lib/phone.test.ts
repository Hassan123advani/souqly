import { describe, expect, it } from 'vitest';
import { normalizePhone } from './phone';

describe('normalizePhone', () => {
  it('removes spaces, dashes and brackets', () => {
    expect(normalizePhone('+92 (300) 123-4567')).toBe('+923001234567');
  });

  it('adds a leading plus when it is missing', () => {
    expect(normalizePhone('923001234567')).toBe('+923001234567');
  });

  it('trims surrounding whitespace and is idempotent', () => {
    const once = normalizePhone('  +92 300 1234567 ');
    expect(once).toBe('+923001234567');
    expect(normalizePhone(once)).toBe(once);
  });
});
