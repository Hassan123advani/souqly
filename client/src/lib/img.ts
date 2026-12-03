/**
 * Cloudinary delivery helpers. Uploaded originals can be several MB; these rewrite a Cloudinary
 * URL so the CDN serves a resized, modern-format (WebP/AVIF via f_auto), auto-quality copy.
 * Anything that is not a plain Cloudinary upload URL (local /uploads, other hosts) is returned
 * untouched, so dev fallbacks and already-transformed URLs keep working.
 */
const CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(v\d+\/.+?(?<!\.svg))$/i;

export function cdnImage(url: string | undefined, width: number): string | undefined {
  if (!url) return url;
  const m = CLOUDINARY.exec(url);
  if (!m) return url;
  return `${m[1]}f_auto,q_auto,c_limit,w_${Math.round(width)}/${m[2]}`;
}

/** `srcset` string for a Cloudinary image at the given widths; undefined for other hosts. */
export function cdnSrcSet(url: string | undefined, widths: number[]): string | undefined {
  if (!url || !CLOUDINARY.test(url)) return undefined;
  return widths.map((w) => `${cdnImage(url, w)} ${w}w`).join(', ');
}
