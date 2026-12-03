import { describe, expect, it } from 'vitest';
import { analyticsLocation, analyticsPath } from './analyticsPath';

describe('analyticsPath (billing review M6)', () => {
  it('redacts tokens in secret routes', () => {
    expect(analyticsPath('/r/abc.def.ghi', '')).toBe('/r/:token');
    expect(analyticsPath('/reset-password', '?token=SECRET&email=a@b.c')).toBe('/reset-password');
    expect(analyticsPath('/verify-email', '?token=SECRET')).toBe('/verify-email');
  });
  it('drops unknown query keys such as google2fa tickets', () => {
    expect(analyticsPath('/login', '?google2fa=TICKET&next=%2Fseller')).toBe('/login');
  });
  it('keeps harmless search params', () => {
    expect(analyticsPath('/search', '?q=shoes&page=2&utm=x')).toBe('/search?q=shoes&page=2');
  });
  it('redacts page_location too', () => {
    expect(analyticsLocation('https://souqly.test/r/tok?x=1')).toBe('https://souqly.test/r/:token');
    expect(analyticsLocation('not a url')).toBe('');
  });
});
