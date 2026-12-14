import { useId } from 'react';
import { cn } from '@/lib/cn';

/**
 * Souqly brand (2026-12-14): a sunset-gold disc holding a teal souq doorway with a cream "S" and a
 * lantern dot above it. Inline SVG: crisp at any size, no image request, and the
 * wordmark follows the surrounding text colour so it reads on light, dark and the dark header.
 * Static copies: client/public/brand/logo-mark.svg and public/favicon.svg.
 */
function Mark({ id }: { id: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sun`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFD36E" />
          <stop offset="1" stopColor="#FF7A45" />
        </linearGradient>
        <linearGradient id={`${id}-door`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#19C3B1" />
          <stop offset="1" stopColor="#06303A" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill={`url(#${id}-sun)`} />
      <path d="M13 54 V31 a19 19 0 0 1 38 0 V54 Z" fill={`url(#${id}-door)`} />
      <path d="M39 24 C39 17.5 25 18.5 25 26 C25 33.5 39 31 39 38.5 C39 46 25 45.5 25 38.5" fill="none" stroke="#FFF6E0" strokeWidth="5" strokeLinecap="round" />
      <circle cx="32" cy="9.5" r="3" fill="#FFF6E0" />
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
        Souq<tspan fill="#FFB020">ly</tspan>
      </text>
    </svg>
  );
}
