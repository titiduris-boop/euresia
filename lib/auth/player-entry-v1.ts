import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentPublicIdentityV1 } from "./public-identity-v1";
import { destinationForEntryV1 } from "./routing-v1";

const getEntryFactsV1 = cache(async () => {
  const client = await createClient();
  const identity = await getCurrentPublicIdentityV1();
  if (!identity || !identity.identityComplete) return { identity, onboarding: false, diagnostic: false };
  // Independent reads; retain the original error/redirect priority below.
  const [onboarding, diagnostic] = await Promise.all([
    client.from("user_onboarding_profiles").select("completed_at").eq("user_id", identity.userId).maybeSingle(),
    client.from("diagnostic_runs").select("id").eq("user_id", identity.userId).eq("status", "completed").limit(1).maybeSingle(),
  ]);
  if (onboarding.error) throw new Error("Unable to load onboarding state");
  if (!onboarding.data?.completed_at) return { identity, onboarding: false, diagnostic: false };
  if (diagnostic.error) throw new Error("Unable to load Diagnostic state");
  return { identity, onboarding: true, diagnostic: Boolean(diagnostic.data) };
});

export async function getPlayerEntryV1(next?: string | null) {
  const { identity, onboarding, diagnostic } = await getEntryFactsV1();
  const returnTo = next ?? (await cookies()).get("cpg-auth-next")?.value;
  return { identity, destination: destinationForEntryV1({ authenticated: Boolean(identity), username: identity?.username ?? null, onboarding, diagnostic }, returnTo) };
}
export async function requireEntryStageV1(stage: "identity" | "onboarding" | "diagnostic" | "complete", next?: string) {
  const entry = await getPlayerEntryV1(next);
  const path = entry.destination.split("?")[0];
  const allowed = stage === "identity" ? ["/auth/username"] : stage === "onboarding" ? ["/onboarding"] : stage === "diagnostic" ? ["/diagnostic"] : [];
  if (!path.startsWith("/protected") && !allowed.includes(path)) redirect(entry.destination);
  return entry;
}
