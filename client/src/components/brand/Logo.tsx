import { cn } from '@/lib/cn';

/**
 * Souqly brand (owner's logo, 2026-12-01): a violet shopping bag with a white "S" and a saffron swoosh on a
 * dark night background. The artwork carries its own dark background, so it is shown as a rounded tile and
 * looks the same in light and dark mode. Source files: client/public/brand/.
 */
export function LogoMark({ className, title = 'Souqly' }: { className?: string; title?: string }) {
  return (
    <img
      src="/brand/logo-mark.webp"
      width={160}
      height={160}
      alt={title}
      aria-hidden={title ? undefined : true}
      decoding="async"
      className={cn('size-9 shrink-0 rounded-md object-cover', className)}
    />
  );
}

/** Full "Souqly" wordmark. Size it with a height class (e.g. `h-10`); the width follows the 748:320 artwork. */
export function Logo({ variant = 'full', className }: { variant?: 'full' | 'mark'; className?: string }) {
  if (variant === 'mark') return <LogoMark className={className} />;
  return (
    <img
      src="/brand/logo-full.webp"
      width={748}
      height={320}
      alt="Souqly"
      decoding="async"
      className={cn('h-10 w-auto shrink-0 rounded-md', className)}
    />
  );
}
