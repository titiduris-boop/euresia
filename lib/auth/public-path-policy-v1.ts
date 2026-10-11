/** Public routes are an exact allowlist except for the existing auth screens. */
const PUBLIC_PAGES_V1 = new Set(["/", "/start", "/mentions-legales", "/confidentialite"]);
export function isPublicEntryPathV1(pathname: string): boolean {
  return PUBLIC_PAGES_V1.has(pathname) || pathname.startsWith("/auth/");
}
