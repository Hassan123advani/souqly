import { describe, expect, it } from 'vitest';
import { randomCode, randomDigits, randomToken, safeEqual, sha256 } from './crypto';
import { escapeHtml } from './sanitize';

describe('random generators', () => {
  it('randomCode avoids ambiguous characters', () => {
    const code = randomCode(200);
    expect(code).toHaveLength(200);
    expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]+$/);
  });
  it('randomDigits returns only digits of the requested length', () => expect(randomDigits(8)).toMatch(/^\d{8}$/));
  it('randomToken is URL-safe and unique', () => {
    const a = randomToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(a).not.toBe(randomToken());
  });
});

describe('sha256 and safeEqual', () => {
  it('hashes known input', () => expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'));
  it('compares equal-length strings in constant time and rejects length mismatch', () => {
    expect(safeEqual('secret', 'secret')).toBe(true);
    expect(safeEqual('secret', 'secreT')).toBe(false);
    expect(safeEqual('secret', 'secret!')).toBe(false);
  });
});

describe('escapeHtml', () => {
  it('escapes markup characters', () => expect(escapeHtml(`<a href="x">Tom & 'Jerry'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;'));
  it('leaves plain text untouched', () => expect(escapeHtml('Rs. 2,299')).toBe('Rs. 2,299'));
});
