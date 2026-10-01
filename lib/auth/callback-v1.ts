import type { SupabaseClient } from "@supabase/supabase-js";
/** No raw errors or tokens in the destination; user verification is mandatory. */
export async function verifyAuthCallbackV1(auth: SupabaseClient["auth"], params: URLSearchParams, confirm = false) {
  if (confirm) {
    const token_hash = params.get("token_hash");
    const type = params.get("type");
    if (!token_hash || (type !== "signup" && type !== "email" && type !== "recovery")) return "error";
    const { error } = await auth.verifyOtp({ token_hash, type });
    if (error) return "error";
  } else {
    const code = params.get("code");
    if (!code) return "error";
    const { error } = await auth.exchangeCodeForSession(code);
    if (error) return "error";
  }
  const { data: { user }, error } = await auth.getUser();
  if (error || !user) return "error";
  return params.get("recovery") === "1" || (confirm && params.get("type") === "recovery") ? "recovery" : "product";
}
