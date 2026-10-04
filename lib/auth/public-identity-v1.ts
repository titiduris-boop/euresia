import "server-only";
import { cache } from "react";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeUsername, validateUsername } from "./identity-rules-v1";

/** Email deliberately excluded from the product read model. */
export const getCurrentPublicIdentityV1 = cache(async (client?: Awaited<ReturnType<typeof createClient>>) => {
  client ??= await createClient();
  const { data: { user }, error } = await getRequestUserV1();
  if (error || !user) return null;
  const { data: profile, error: profileError } = await client.from("profiles").select("username").eq("id", user.id).maybeSingle();
  if (profileError) throw new Error("Impossible de lire le profil.");
  return { userId: user.id, username: profile?.username ?? null, identityComplete: Boolean(profile?.username) };
});
export async function claimCurrentUsernameV1(value: string) {
  const identity = await getCurrentPublicIdentityV1();
  if (!identity) return "unauthenticated";
  const invalid = validateUsername(value);
  if (invalid) return invalid;
  const { data, error } = await createAdminClient().rpc("claim_username_v1", {
    p_user_id: identity.userId, p_username: normalizeUsername(value),
  });
  if (error) return "unavailable";
  return data as string;
}
