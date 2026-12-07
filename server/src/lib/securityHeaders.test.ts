import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '../../..');
const vercel = JSON.parse(readFileSync(resolve(root, 'vercel.json'), 'utf8')) as { headers: { source: string; headers: { key: string; value: string }[] }[] };
const header = (name: string) => vercel.headers.find((h) => h.source === '/(.*)')?.headers.find((h) => h.key === name)?.value ?? '';

describe('SPA security headers in vercel.json (security review M5)', () => {
  it('sets the baseline headers on every path', () => {
    expect(header('X-Frame-Options')).toBe('DENY');
    expect(header('X-Content-Type-Options')).toBe('nosniff');
    expect(header('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(header('Strict-Transport-Security')).toMatch(/max-age=\d{7,}/);
    expect(header('Permissions-Policy')).toContain('geolocation=(self)');
  });
  it('CSP forbids framing/objects and allows the integrations we use', () => {
    const csp = header('Content-Security-Policy');
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain('https://fonts.googleapis.com');
    expect(csp).toContain('https://fonts.gstatic.com');
    expect(csp).toContain('https://www.googletagmanager.com');
    expect(csp).toContain('res.cloudinary.com');
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/);
  });
  it('index.html has no inline script or inline event handler (the CSP would block them)', () => {
    const html = readFileSync(resolve(root, 'client/index.html'), 'utf8');
    const tags = [...html.matchAll(/<script[^>]*>/g)].map((m) => m[0]);
    expect(tags.length).toBeGreaterThan(0);
    for (const tag of tags) expect(tag).toContain("src=");
    expect(html).not.toMatch(/\son[a-z]+\s*=/i);
    expect(header('Content-Security-Policy')).not.toContain('sha256-');
  });
});
