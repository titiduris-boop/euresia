import type { SupabaseClient } from "@supabase/supabase-js";
import { authCallbackUrl } from "./routing-v1";
import { authErrorMessage, validatePassword } from "./identity-rules-v1";
export type AuthModeV1 = "login" | "signup" | "forgot" | "update";
export async function submitAuthV1(auth: SupabaseClient["auth"], mode: AuthModeV1, input: {
  email: string; password: string; confirmation: string; origin: string; next?: string | null;
}): Promise<{ error?: string; destination?: string; sent?: boolean }> {
  if (mode === "signup" || mode === "update") {
    const error = validatePassword(input.password, input.confirmation);
    if (error) return { error };
  }
  if (mode !== "update" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return { error: "Saisis une adresse email valide." };
  try {
    if (mode === "signup") {
      const { data, error } = await auth.signUp({ email: input.email.trim(), password: input.password, options: { emailRedirectTo: authCallbackUrl(input.origin, input.next) } });
      if (error) return { error: authErrorMessage(error) };
      return { destination: data.session ? "/auth/continue" : "/auth/sign-up-success" };
    }
    if (mode === "login") {
      const { error } = await auth.signInWithPassword({ email: input.email.trim(), password: input.password });
      return error ? { error: authErrorMessage(error) } : { destination: "/auth/continue" };
    }
    if (mode === "forgot") {
      const { error } = await auth.resetPasswordForEmail(input.email.trim(), { redirectTo: authCallbackUrl(input.origin, null, true) });
      // No account-existence information; transport/rate errors remain generic.
      return error ? { error: authErrorMessage(error) } : { sent: true };
    }
    const { error } = await auth.updateUser({ password: input.password });
    return error ? { error: authErrorMessage(error) } : { destination: "/auth/continue" };
  } catch { return { error: "Impossible de te connecter pour le moment. Réessaie dans un instant." }; }
}
export async function startGoogleV1(auth: SupabaseClient["auth"], origin: string, next?: string | null) {
  try {
    const { error } = await auth.signInWithOAuth({ provider: "google", options: { redirectTo: authCallbackUrl(origin, next) } });
    return error ? authErrorMessage(error) : null;
  } catch { return "Impossible de te connecter pour le moment. Réessaie dans un instant."; }
}
