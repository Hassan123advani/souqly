import { env } from '../../config/env';
import { AppError } from '../../lib/AppError';

/**
 * A media reference sent in a JSON body must be one WE stored, under a folder the caller owns
 * (e.g. `tmp/{userId}/` during onboarding, `stores/{storeId}/` afterwards). Prevents pointing a
 * store logo at another user's private upload or at an arbitrary external URL.
 */
export function assertOwnedMedia(
  media: { url: string; key: string } | undefined | null,
  prefixes: string[],
  /** Our Cloudinary account (security review M9): a cloudinary.com URL from any other account is refused. */
  cloudName: string | undefined = env.CLOUDINARY_CLOUD_NAME,
): void {
  if (!media) return;
  const { url, key } = media;
  const keyOk = !key.includes('..') && !key.startsWith('/') && prefixes.some((p) => key.startsWith(p));
  let urlOk = url === `/uploads/${key}`;
  if (!urlOk) {
    try {
      const u = new URL(url);
      urlOk =
        u.protocol === 'https:' &&
        u.hostname === 'res.cloudinary.com' &&
        u.pathname.includes(`/${key}`) &&
        // When Cloudinary is configured the URL must live in OUR account: /{cloud}/...
        (!cloudName || u.pathname.startsWith(`/${cloudName}/`));
    } catch {
      urlOk = false;
    }
  }
  if (!keyOk || !urlOk) throw new AppError(400, 'INVALID_MEDIA', 'Upload files through Souqly before using them');
}

export const tmpPrefix = (userId: string) => `tmp/${userId}/`;
export const storePrefix = (storeId: string) => `stores/${storeId}/`;
