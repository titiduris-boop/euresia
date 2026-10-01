import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Shared only by Home and progression; preserves the existing entry flow. */
export async function requirePlayerEntryV1() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) redirect("/auth/login");

  const { data: onboardingState, error: onboardingStateError } = await supabase
    .from("user_onboarding_profiles")
    .select("completed_at")
    .eq("user_id", user.id)
    .maybeSingle();
  if (onboardingStateError) throw new Error("Unable to load onboarding state");
  if (!onboardingState?.completed_at) redirect("/onboarding");

  const { data: completedDiagnostic, error: completedDiagnosticError } = await supabase
    .from("diagnostic_runs")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "completed")
    .limit(1)
    .maybeSingle();
  if (completedDiagnosticError) throw new Error("Unable to load Diagnostic state");
  if (!completedDiagnostic) redirect("/diagnostic");
}
