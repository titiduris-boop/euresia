import { createClient } from "@supabase/supabase-js";
/** Verify the email code without replacing browser cookies before the returned
 * identity has been checked. Tokens stay in memory and use official Auth APIs. */
export function createTransientAuthV1() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { storageKey: "euresia-email-verification-v1", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }).auth;
}
