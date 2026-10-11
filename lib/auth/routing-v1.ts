import { canonicalPlayerUrlV1, isPlayerUrlV1, PLAYER_HOME_URL_V1 } from "../routes/player-urls-v1.ts";
/** Product return destinations only: no auth loops, external URL, encoded ambiguity or private query. */
export function safeInternalDestination(value?: string | null): string {
  if (!value || /[\\%\s?#]/.test(value)) return PLAYER_HOME_URL_V1;
  const canonical = canonicalPlayerUrlV1(value);
  if (!isPlayerUrlV1(canonical)) return PLAYER_HOME_URL_V1;
  return canonical;
}
export type EntryStateV1 = { authenticated: boolean; username: string | null; onboarding: boolean; diagnostic: boolean };
export function destinationForEntryV1(state: EntryStateV1, next?: string | null) {
  const destination = safeInternalDestination(next);
  const suffix = destination === PLAYER_HOME_URL_V1 ? "" : `?next=${encodeURIComponent(destination)}`;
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
