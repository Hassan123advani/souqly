import { describe, expect, it } from 'vitest';
import { assertOwnedMedia } from './media';

const key = 'tmp/u1/proof.png';
const ours = { key, url: `https://res.cloudinary.com/souqly-cloud/image/upload/v1/${key}` };
const theirs = { key, url: `https://res.cloudinary.com/attacker/image/upload/v1/${key}` };

describe('assertOwnedMedia (security review M9)', () => {
  it('accepts a URL in our Cloudinary account', () => {
    expect(() => assertOwnedMedia(ours, ['tmp/u1/'], 'souqly-cloud')).not.toThrow();
  });
  it('refuses a cloudinary.com URL from another account', () => {
    expect(() => assertOwnedMedia(theirs, ['tmp/u1/'], 'souqly-cloud')).toThrow(/Upload files through Souqly/);
  });
  it('still accepts local dev uploads and refuses foreign keys', () => {
    expect(() => assertOwnedMedia({ key, url: `/uploads/${key}` }, ['tmp/u1/'], undefined)).not.toThrow();
    expect(() => assertOwnedMedia({ key, url: `/uploads/${key}` }, ['tmp/other/'], undefined)).toThrow();
  });
});
