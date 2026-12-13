import { describe, expect, it, vi } from 'vitest';
import { TtlCache } from './cache';

describe('TtlCache', () => {
  // The cache is switched off under NODE_ENV=test so other tests always see fresh data.
  it('calls the loader every time while running under test', async () => {
    const cache = new TtlCache<number>(60_000);
    const load = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2);
    expect(await cache.get('k', load)).toBe(1);
    expect(await cache.get('k', load)).toBe(2);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('passes loader errors through', async () => {
    const cache = new TtlCache<number>(60_000);
    await expect(cache.get('k', () => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
  });

  it('clear() is safe on an empty cache', () => {
    expect(() => new TtlCache<number>(1000).clear()).not.toThrow();
  });
});
