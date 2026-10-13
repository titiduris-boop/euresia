import type { SupabaseClient } from "@supabase/supabase-js";
import { safeInternalDestination } from "./routing-v1.ts";
// Opening a login link in a browser with an anonymous session must not replace it
// before confirmation. No code is exchanged or cookie changed at this stage.
export async function anonymousCallbackInterceptionV1(auth: SupabaseClient["auth"], url: URL, confirm: boolean) {
  const { data: { user }, error } = await auth.getUser();
  if (error && error.name !== "AuthSessionMissingError") throw new Error("Session unavailable");
  if (!user?.is_anonymous) return null;
  const target = new URL("/auth/confirm-switch", url.origin);
  for (const field of ["code", "token_hash", "type", "recovery"]) {
    const value = url.searchParams.get(field);
    if (value && value.length <= 4096) target.searchParams.set(field, value);
  }
  target.searchParams.set("flow", confirm ? "confirm" : "callback");
  target.searchParams.set("next", safeInternalDestination(url.searchParams.get("next")));
  return target;
}
