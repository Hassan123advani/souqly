import type { ReactNode } from 'react';

/**
 * Soft 3D-style artwork for the top-level categories (inline SVG: ~1 KB each, transparent,
 * crisp at any size, nothing extra to download). Keyed by category slug; unknown slugs fall
 * back to the Lucide icon in `CategoryTile`.
 */
const Grad = ({ id, a, b, x2 = 0, y2 = 1 }: { id: string; a: string; b: string; x2?: number; y2?: number }) => (
  <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
    <stop offset="0" stopColor={a} />
    <stop offset="1" stopColor={b} />
  </linearGradient>
);
const Shine = ({ d }: { d: string }) => <path d={d} fill="#fff" opacity=".35" />;
const Shadow = () => <ellipse cx="32" cy="58" rx="17" ry="3" fill="#000" opacity=".14" />;

const ART: Record<string, (p: string) => ReactNode> = {
  'womens-fashion': (p) => (
    <>
      <defs><Grad id={`${p}a`} a="#F58AA8" b="#C23B6B" /></defs>
      <Shadow />
      <path d="M26 6c2 4 10 4 12 0l8 6-5 9-3-2v29c0 2-2 4-4 4H30c-2 0-4-2-4-4V19l-3 2-5-9z" fill={`url(#${p}a)`} />
      <path d="M28 6c1 6 7 6 8 0" fill="none" stroke="#fff" strokeWidth="1.5" opacity=".6" />
      <path d="M27 26h10M26 34h12" stroke="#F2A93B" strokeWidth="2.2" strokeLinecap="round" />
      <Shine d="M24 14l-5 0 3-1.5z M27 22v18" />
    </>
  ),
  'mens-fashion': (p) => (
    <>
      <defs><Grad id={`${p}a`} a="#4FA3E0" b="#1F5E99" /></defs>
      <Shadow />
      <path d="M22 8l10 5 10-5 12 8-6 10-5-3v26c0 2-1 4-3 4H24c-2 0-3-2-3-4V23l-5 3-6-10z" fill={`url(#${p}a)`} />
      <path d="M26 9l6 9 6-9" fill="#fff" opacity=".9" />
      <path d="M32 18v36" stroke="#fff" strokeWidth="1.4" opacity=".4" />
      <circle cx="32" cy="26" r="1.3" fill="#fff" /><circle cx="32" cy="35" r="1.3" fill="#fff" />
    </>
  ),
  'mobiles-tablets': (p) => (
    <>
      <defs><Grad id={`${p}a`} a="#3C4A57" b="#12181E" /><Grad id={`${p}b`} a="#5DD6C8" b="#0E5E5A" x2={1} y2={1} /></defs>
      <Shadow />
      <rect x="18" y="5" width="28" height="52" rx="6" fill={`url(#${p}a)`} />
      <rect x="21" y="10" width="22" height="41" rx="3" fill={`url(#${p}b)`} />
      <circle cx="32" cy="8" r="1" fill="#6B7A87" />
      <circle cx="32" cy="30" r="6" fill="#fff" opacity=".35" />
      <path d="M22 11l10 0-10 14z" fill="#fff" opacity=".22" />
    </>
  ),
  'electronic-devices': (p) => (
    <>
      <defs><Grad id={`${p}a`} a="#4A5560" b="#171C21" /><Grad id={`${p}b`} a="#F2A93B" b="#C77E0E" /></defs>
      <Shadow />
      <path d="M13 36V30a19 19 0 0138 0v6" fill="none" stroke={`url(#${p}a)`} strokeWidth="5" strokeLinecap="round" />
      <rect x="9" y="33" width="11" height="19" rx="5" fill={`url(#${p}b)`} />
      <rect x="44" y="33" width="11" height="19" rx="5" fill={`url(#${p}b)`} />
      <Shine d="M11 37h3v9h-3z M46 37h3v9h-3z" />
    </>
  ),
  'home-living': (p) => (
    <>
      <defs><Grad id={`${p}a`} a="#F6C86B" b="#D98A1E" /><Grad id={`${p}b`} a="#19827C" b="#0A403D" /></defs>
      <Shadow />
      <path d="M32 8l22 20v26H10V28z" fill={`url(#${p}b)`} />
      <path d="M32 4l26 23-3 3-23-20L9 30l-3-3z" fill="#D6453D" />
      <rect x="26" y="36" width="12" height="18" rx="2" fill={`url(#${p}a)`} />
      <rect x="14" y="32" width="8" height="8" rx="1.5" fill="#FBF8F3" opacity=".9" />
      <rect x="42" y="32" width="8" height="8" rx="1.5" fill="#FBF8F3" opacity=".9" />
      <circle cx="35.5" cy="46" r="1" fill="#8A4B0F" />
    </>
  ),
  'kitchen-dining': (p) => (
    <>
      <defs><Grad id={`${p}a`} a="#C6CED4" b="#6B7A87" /><Grad id={`${p}b`} a="#E4604F" b="#A8261F" /></defs>
      <Shadow />
      <rect x="6" y="26" width="8" height="5" rx="2.5" fill={`url(#${p}a)`} />
      <rect x="50" y="26" width="8" height="5" rx="2.5" fill={`url(#${p}a)`} />
      <path d="M11 26h42v14a14 14 0 01-14 14H25A14 14 0 0111 40z" fill={`url(#${p}b)`} />
      <rect x="9" y="22" width="46" height="7" rx="3.5" fill={`url(#${p}a)`} />
      <rect x="29" y="16" width="6" height="6" rx="3" fill="#6B7A87" />
      <Shine d="M15 31h4v10h-4z" />
      <path d="M24 12c0-3 3-3 3-6M32 11c0-3 3-3 3-6M40 12c0-3 3-3 3-6" fill="none" stroke="#9AA6AF" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  'beauty-personal-care': (p) => (
    <>
      <defs><Grad id={`${p}a`} a="#F9B7C9" b="#D6568A" /><Grad id={`${p}b`} a="#F6C86B" b="#C98A12" /></defs>
      <Shadow />
      <rect x="14" y="30" width="22" height="24" rx="4" fill={`url(#${p}a)`} />
      <rect x="17" y="22" width="16" height="9" rx="2" fill={`url(#${p}b)`} />
      <rect x="21" y="14" width="8" height="9" rx="2" fill="#3C4A57" />
      <rect x="40" y="26" width="10" height="28" rx="3" fill={`url(#${p}b)`} />
      <path d="M40 26l5-12 5 12z" fill="#D6453D" />
      <Shine d="M17 34h3v16h-3z" />
    </>
  ),
  groceries: (p) => (
    <>
      <defs><Grad id={`${p}a`} a="#E7B677" b="#A76B2D" /></defs>
      <Shadow />
      <circle cx="24" cy="24" r="8" fill="#D6453D" /><circle cx="22" cy="22" r="2.5" fill="#fff" opacity=".4" />
      <path d="M32 10c6 0 8 6 8 6s-6 1-8-3z" fill="#1F8A5B" />
      <ellipse cx="42" cy="22" rx="5" ry="9" fill="#F2A93B" transform="rotate(20 42 22)" />
      <path d="M10 30h44l-4 22c-.4 2-2 3-4 3H18c-2 0-3.600-1-4-3z" fill={`url(#${p}a)`} />
      <path d="M18 30l6-12M46 30l-6-12" stroke="#8A4B0F" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M20 38v12M32 38v12M44 38v12" stroke="#fff" strokeWidth="1.6" opacity=".3" />
    </>
  ),
  'kids-toys': (p) => (
    <>
      <defs><Grad id={`${p}a`} a="#F58A6F" b="#D6453D" /><Grad id={`${p}b`} a="#5BB8F0" b="#2F6FB0" /><Grad id={`${p}c`} a="#FFD36B" b="#E5A21F" /></defs>
      <Shadow />
      <rect x="8" y="34" width="24" height="20" rx="3" fill={`url(#${p}a)`} />
      <rect x="32" y="34" width="24" height="20" rx="3" fill={`url(#${p}b)`} />
      <rect x="20" y="14" width="24" height="20" rx="3" fill={`url(#${p}c)`} />
      {[[14,38],[20,38],[38,38],[44,38],[26,18],[32,18]].map(([x,y]) => <circle key={`${x}${y}`} cx={x+3} cy={y+1.5} r="2.4" fill="#fff" opacity=".45" />)}
    </>
  ),
  'sports-outdoors': (p) => (
    <>
      <defs><Grad id={`${p}a`} a="#F6A15B" b="#C45E14" /></defs>
      <Shadow />
      <circle cx="32" cy="31" r="22" fill={`url(#${p}a)`} />
      <path d="M32 9v44M10 31h44M16 15c8 6 8 26 0 32M48 15c-8 6-8 26 0 32" fill="none" stroke="#5A2E0A" strokeWidth="1.8" opacity=".75" />
      <Shine d="M20 17c4-5 10-7 14-6-5 1-10 4-14 6z" />
    </>
  ),
  'books-stationery': (p) => (
    <>
      <defs><Grad id={`${p}a`} a="#19827C" b="#0A403D" /><Grad id={`${p}b`} a="#F2A93B" b="#C98A12" /></defs>
      <Shadow />
      <rect x="12" y="10" width="34" height="44" rx="3" fill={`url(#${p}a)`} />
      <rect x="9" y="10" width="6" height="44" rx="2" fill="#07302E" />
      <rect x="20" y="18" width="20" height="9" rx="2" fill="#FBF8F3" opacity=".9" />
      <path d="M20 34h20M20 40h14" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".5" />
      <path d="M50 12l6 6-20 30-8 2 2-8z" fill={`url(#${p}b)`} />
      <path d="M50 12l6 6-3 3-6-6z" fill="#D6453D" />
    </>
  ),
  'jewelry-watches': (p) => (
    <>
      <defs><Grad id={`${p}a`} a="#7FE3F5" b="#2BA3C4" /><Grad id={`${p}b`} a="#FFE08A" b="#D9A21F" /></defs>
      <Shadow />
      <path d="M18 8h28l10 14-24 32L8 22z" fill={`url(#${p}a)`} />
      <path d="M8 22h48M18 8l14 46M46 8L32 54M25 8l-7 14 14 32M39 8l7 14-14 32" fill="none" stroke="#fff" strokeWidth="1.3" opacity=".7" />
      <path d="M18 8l7 14h14l7-14z" fill="#fff" opacity=".28" />
      <circle cx="50" cy="12" r="4" fill={`url(#${p}b)`} />
    </>
  ),
  'shoes-bags': (p) => (
    <>
      <defs><Grad id={`${p}a`} a="#E0553F" b="#8F1F16" /><Grad id={`${p}b`} a="#FBF8F3" b="#C9C1B3" /></defs>
      <Shadow />
      <path d="M6 22l12-3 4 8c6 2 12 5 18 8l12 3c4 1 6 3 6 7v4c0 2-1 3-3 3H8c-2 0-3-1-3-3z" fill={`url(#${p}a)`} />
      <path d="M5 46h54v6c0 2-1 3-3 3H8c-2 0-3-1-3-3z" fill={`url(#${p}b)`} />
      <path d="M24 30l4-3M30 33l4-3M36 36l4-3" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <Shine d="M9 26l8-2 1 5-9 2z" />
    </>
  ),
  vehicles: (p) => (
    <>
      <defs><Grad id={`${p}a`} a="#E4604F" b="#9C241B" /><Grad id={`${p}b`} a="#BFE6F5" b="#6AA9C4" /></defs>
      <Shadow />
      <path d="M6 40l4-10c1-3 3-4 6-4h6l6-9c1-2 3-3 5-3h12c3 0 5 1 6 3l6 9c4 1 7 4 7 8v6c0 2-1 3-3 3H9c-2 0-3-1-3-3z" fill={`url(#${p}a)`} />
      <path d="M26 26l5-8h14l5 8z" fill={`url(#${p}b)`} />
      <circle cx="19" cy="46" r="7" fill="#1F262B" /><circle cx="19" cy="46" r="3" fill="#C6CED4" />
      <circle cx="45" cy="46" r="7" fill="#1F262B" /><circle cx="45" cy="46" r="3" fill="#C6CED4" />
      <rect x="53" y="34" width="5" height="4" rx="1.500" fill="#FFE08A" />
    </>
  ),
};

/** Extra category slugs that reuse another category's artwork (e.g. broad umbrella categories). */
const ALIASES: Record<string, string> = { fashion: 'womens-fashion', electronics: 'electronic-devices', 'home-and-kitchen': 'home-living' };
const resolve = (slug?: string): string | undefined => (slug ? (slug in ART ? slug : ALIASES[slug]) : undefined);

export const hasCategoryArt = (slug?: string): boolean => !!resolve(slug);

export function CategoryArt({ slug, className }: { slug: string; className?: string }) {
  const key = resolve(slug);
  const render = key ? ART[key] : undefined;
  if (!render || !key) return null;
  const p = `ca-${key}-`;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden focusable="false">
      {render(p)}
    </svg>
  );
}
