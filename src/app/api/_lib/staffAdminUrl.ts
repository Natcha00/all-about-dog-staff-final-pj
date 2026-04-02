import { getBaseUrl } from "./withAuthRefresh";

/**
 * Admin CRUD routes (Bearer staff token + AdminGuard) — backend prefix `/admin/...`.
 * The admin menu flag still uses `/staff/admin/menu` in `api/admin/menu/route.ts` only.
 */
export function staffAdminUrl(suffix: string): string {
  const base = getBaseUrl();
  const s = suffix.startsWith("/") ? suffix : `/${suffix}`;
  return `${base}/admin${s}`;
}
