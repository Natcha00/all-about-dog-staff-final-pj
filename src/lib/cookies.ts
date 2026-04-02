/**
 * Get a cookie value by name (client-side only).
 * Use for accessToken and other auth cookies in browser.
 */
export function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${encodeURIComponent(name)}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

/** Cookie name used for backend API auth */
export const ACCESS_TOKEN_COOKIE = "accessToken";

/** Get accessToken from cookies for Authorization header */
export function getAccessToken(): string | null {
  return getCookie(ACCESS_TOKEN_COOKIE);
}
