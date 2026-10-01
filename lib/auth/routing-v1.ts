/** Product return destinations only: no auth loops, external URL, encoded ambiguity or private query. */
export function safeInternalDestination(value?: string | null): string {
  if (!value || /[\\%\s?#]/.test(value)) return "/protected";
  if (!/^\/protected(?:\/[A-Za-z0-9_-]+)*$/.test(value)) return "/protected";
  return value;
}
export type EntryStateV1 = { authenticated: boolean; username: string | null; onboarding: boolean; diagnostic: boolean };
export function destinationForEntryV1(state: EntryStateV1, next?: string | null) {
  const destination = safeInternalDestination(next);
  const suffix = destination === "/protected" ? "" : `?next=${encodeURIComponent(destination)}`;
  if (!state.authenticated) return "/auth/login" + suffix;
  if (!state.username) return "/auth/username" + suffix;
  if (!state.onboarding) return "/onboarding" + suffix;
  if (!state.diagnostic) return "/diagnostic" + suffix;
  return destination;
}
export function authCallbackUrl(origin: string, next?: string | null, recovery = false) {
  const url = new URL("/auth/callback", origin);
  if (recovery) url.searchParams.set("recovery", "1");
  else url.searchParams.set("next", safeInternalDestination(next));
  return url.href;
}
