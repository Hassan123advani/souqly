import { beforeEach, describe, expect, it } from 'vitest';
import { clearErrors, recentErrors, recordError } from './errorRing';

const ev = (n: number) => ({ at: `t${n}`, method: 'GET', path: `/p${n}`, status: 500, code: 'X', message: `m${n}` });

describe('errorRing', () => {
  beforeEach(() => clearErrors());
  it('returns newest first', () => {
    recordError(ev(1));
    recordError(ev(2));
    expect(recentErrors().map((e) => e.at)).toEqual(['t2', 't1']);
  });
  it('keeps only the last 50 events', () => {
    for (let i = 0; i < 60; i++) recordError(ev(i));
    const all = recentErrors();
    expect(all).toHaveLength(50);
    expect(all[0]!.at).toBe('t59');
    expect(all[49]!.at).toBe('t10');
  });
  it('truncates long messages and paths', () => {
    recordError({ ...ev(1), message: 'x'.repeat(500), path: '/'.repeat(500) });
    const [e] = recentErrors();
    expect(e!.message).toHaveLength(300);
    expect(e!.path).toHaveLength(200);
  });
});
