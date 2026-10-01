import { Suspense } from "react";
import { redirect } from "next/navigation";
import { HomeOverview } from "@/components/home/home-overview";
import { getPlayerProgressionV1 } from "@/lib/progression/player-progression-v1";
import { createClient } from "@/lib/supabase/server";

function HomeLoading() {
  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-8" aria-busy="true">
      <p className="text-sm text-muted-foreground" role="status">Chargement de ton profil...</p>
    </main>
  );
}

async function HomeContent() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  // Preserve the entry flow: auth → onboarding → completed Diagnostic.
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

  const progression = await getPlayerProgressionV1();
  return <HomeOverview progression={progression} />;
}

export default function ProtectedPage() {
  return <Suspense fallback={<HomeLoading />}><HomeContent /></Suspense>;
}
