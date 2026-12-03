import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/cn';
import { cdnImage, cdnSrcSet } from '@/lib/img';

/** Lazy image with a fixed aspect ratio box (no layout shift) and a calm fallback when it fails. */
export function ProductImage({
  src,
  alt,
  className,
  imgClassName,
  eager,
  sizes,
  fit = 'cover',
}: {
  src?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
  sizes?: string;
  /** `contain` shows the whole product on a clean light background (studio look). */
  fit?: 'cover' | 'contain';
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  return (
    <div className={cn('relative overflow-hidden', fit === 'contain' ? 'bg-white' : 'bg-surface-2', className)}>
      {!loaded && !failed && src && <div className="skeleton absolute inset-0 rounded-none" aria-hidden />}
      {src && !failed ? (
        <img
          src={cdnImage(src, 640)}
          srcSet={cdnSrcSet(src, [320, 640, 960])}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          decoding="async"
          sizes={sizes ?? '(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw'}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn(
            'size-full transition-[opacity,transform,filter] duration-400 ease-souq',
            fit === 'contain' ? 'object-contain p-2 mix-blend-multiply' : 'object-cover',
            loaded ? 'opacity-100 blur-0' : 'opacity-0 blur-md',
            imgClassName,
          )}
        />
      ) : (
        <div className="grid size-full place-items-center text-fg-subtle" role="img" aria-label={alt}>
          <ImageOff className="size-8" aria-hidden />
        </div>
      )}
    </div>
  );
}
