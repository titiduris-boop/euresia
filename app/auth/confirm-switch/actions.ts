"use server";
import { createClient } from "@/lib/supabase/server";
import { verifyAuthCallbackV1 } from "@/lib/auth/callback-v1";
import { safeInternalDestination } from "@/lib/auth/routing-v1";
export type AuthSwitchStateV1 = { error: string; redirectTo?: string };
export async function confirmAuthSwitchV1(_previous: AuthSwitchStateV1, form: FormData): Promise<AuthSwitchStateV1> {
  try {
    const client = await createClient();
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user?.is_anonymous || user.id !== form.get("expectedUserId")) return { error: "Ta session a changé. Annule et ouvre à nouveau le lien pour continuer." };
    const params = new URLSearchParams();
    for (const field of ["code", "token_hash", "type", "recovery"]) {
      const value = form.get(field);
      if (typeof value === "string" && value.length <= 4096) params.set(field, value);
    }
    const result = await verifyAuthCallbackV1(client.auth, params, form.get("flow") === "confirm");
    if (result === "error") return { error: "Ce lien n’a pas pu être vérifié. Demande un nouveau lien de connexion." };
    const next = safeInternalDestination(String(form.get("next") ?? ""));
    return { error: "", redirectTo: result === "recovery" ? "/auth/update-password" : `/auth/continue?next=${encodeURIComponent(next)}` };
  } catch { return { error: "La connexion n’a pas pu être confirmée. Réessaie dans un instant." }; }
}
