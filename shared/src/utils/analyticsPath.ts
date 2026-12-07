/**
 * The path (and query) that may be sent to Google Analytics. Secrets travel in URLs here
 * (reset / verify tokens, receipt links, the Google 2FA ticket), so those are redacted and
 * only an allow-list of harmless query keys is kept.
 */
const SAFE_QUERY_KEYS = new Set(['q', 'page', 'sort', 'category', 'cat', 'store', 'brand', 'min', 'max', 'rating']);
const SECRET_ROUTES: Array<[RegExp, string]> = [
  [/^\/r\/[^/]+/, '/r/:token'],
  [/^\/reset-password(\/.*)?$/, '/reset-password'],
  [/^\/verify-email(\/.*)?$/, '/verify-email'],
  [/^\/track\/[^/]+/, '/track/:token'],
];

export function analyticsPath(pathname: string, search: string): string {
  for (const [re, replacement] of SECRET_ROUTES) if (re.test(pathname)) return replacement;
  const params = new URLSearchParams(search);
  const kept = new URLSearchParams();
  for (const [k, v] of params) if (SAFE_QUERY_KEYS.has(k)) kept.append(k, v);
  const qs = kept.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/** Same rule for a full URL (`page_location`): origin + redacted path. */
export function analyticsLocation(href: string): string {
  try {
    const u = new URL(href);
    return `${u.origin}${analyticsPath(u.pathname, u.search)}`;
  } catch {
    return '';
  }
}
