import { useId } from 'react';
import { cn } from '@/lib/cn';

/**
 * Souqly brand (2026-12-03): a teal tile with a saffron arch handle on a white bag carrying an "S"
 * (the souq doorway + shopping bag). Inline SVG: crisp at any size, no image request, and the
 * wordmark follows the surrounding text colour so it reads on light, dark and the dark header.
 * Static copies: client/public/brand/logo-mark.svg and public/favicon.svg.
 */
function Mark({ id }: { id: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#14877F" />
          <stop offset="1" stopColor="#0A3A38" />
        </linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFC95C" />
          <stop offset="1" stopColor="#F2A93B" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${id}-bg)`} />
      <path d="M21 25 V21 a11 11 0 0 1 22 0 V25" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="4.4" strokeLinecap="round" />
      <path d="M15 25 H49 L47 52 a4 4 0 0 1 -4 3.6 H21 a4 4 0 0 1 -4 -3.6 Z" fill="#FFF8EC" />
      <path d="M39 36.5 C39 31.5 25 32 25 37.2 C25 42.4 39 41 39 46.4 C39 51.6 25 51.4 25 46.6" fill="none" stroke="#0E5E5A" strokeWidth="4.2" strokeLinecap="round" />
      <circle cx="49.5" cy="14.5" r="3.4" fill="#F2A93B" />
    </g>
  );
}

export function LogoMark({ className, title = 'Souqly' }: { className?: string; title?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 64 64" role={title ? 'img' : undefined} aria-label={title || undefined} aria-hidden={title ? undefined : true} className={cn('size-9 shrink-0', className)}>
      <Mark id={id} />
    </svg>
  );
}

export function Logo({ variant = 'full', className }: { variant?: 'full' | 'mark'; className?: string }) {
  const id = useId().replace(/:/g, '');
  if (variant === 'mark') return <LogoMark className={className} />;
  return (
    <svg viewBox="0 0 214 64" role="img" aria-label="Souqly" className={cn('h-10 w-auto shrink-0 text-fg', className)}>
      <Mark id={id} />
      <text x="78" y="43.5" fontFamily="'Plus Jakarta Sans', system-ui, sans-serif" fontSize="35" fontWeight="800" letterSpacing="-1" fill="currentColor">
        Souq<tspan fill="#F2A93B">ly</tspan>
      </text>
    </svg>
  );
}
