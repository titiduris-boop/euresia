import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentPublicIdentityV1 } from "./public-identity-v1";
import { destinationForEntryV1 } from "./routing-v1";

export async function getPlayerEntryV1(next?: string | null) {
  const client = await createClient();
  const identity = await getCurrentPublicIdentityV1(client);
  const returnTo = next ?? (await cookies()).get("cpg-auth-next")?.value;
  if (!identity || !identity.identityComplete) return { identity, destination: destinationForEntryV1({ authenticated: Boolean(identity), username: null, onboarding: false, diagnostic: false }, returnTo) };
  const onboarding = await client.from("user_onboarding_profiles").select("completed_at").eq("user_id", identity.userId).maybeSingle();
  if (onboarding.error) throw new Error("Unable to load onboarding state");
  if (!onboarding.data?.completed_at) return { identity, destination: destinationForEntryV1({ authenticated: true, username: identity.username, onboarding: false, diagnostic: false }, returnTo) };
  const diagnostic = await client.from("diagnostic_runs").select("id").eq("user_id", identity.userId).eq("status", "completed").limit(1).maybeSingle();
  if (diagnostic.error) throw new Error("Unable to load Diagnostic state");
  return { identity, destination: destinationForEntryV1({ authenticated: true, username: identity.username, onboarding: Boolean(onboarding.data?.completed_at), diagnostic: Boolean(diagnostic.data) }, returnTo) };
}
export async function requireEntryStageV1(stage: "identity" | "onboarding" | "diagnostic" | "complete", next?: string) {
  const entry = await getPlayerEntryV1(next);
  const path = entry.destination.split("?")[0];
  const allowed = stage === "identity" ? ["/auth/username"] : stage === "onboarding" ? ["/onboarding"] : stage === "diagnostic" ? ["/diagnostic"] : [];
  if (!path.startsWith("/protected") && !allowed.includes(path)) redirect(entry.destination);
  return entry;
}
