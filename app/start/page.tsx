import {
  Suspense,
} from "react";

import {
  redirect,
} from "next/navigation";

import {
  createClient,
} from "@/lib/supabase/server";

function StartLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <p className="text-sm text-muted-foreground">
        Préparation de ton expérience...
      </p>
    </main>
  );
}

async function StartContent() {
  const supabase =
    await createClient();

  const {
    data: { user },
  } =
    await supabase.auth.getUser();

  if (!user) {
    return redirect(
      "/auth/login",
    );
  }

  // =======================================================
  // 1. Onboarding
  // =======================================================

  const {
    data: onboarding,
    error: onboardingError,
  } = await supabase
    .from(
      "user_onboarding_profiles",
    )
    .select(`
      completed_at
    `)
    .eq(
      "user_id",
      user.id,
    )
    .maybeSingle();

  if (
    onboardingError
  ) {
    console.error(
      "Unable to resolve onboarding state",
      onboardingError,
    );

    throw new Error(
      "Unable to resolve onboarding state",
    );
  }

  if (
    !onboarding?.completed_at
  ) {
    return redirect(
      "/onboarding",
    );
  }

  // =======================================================
  // 2. Diagnostic
  // =======================================================

  const {
    data: completedDiagnostic,
    error: diagnosticError,
  } = await supabase
    .from(
      "diagnostic_runs",
    )
    .select(`
      id
    `)
    .eq(
      "user_id",
      user.id,
    )
    .eq(
      "status",
      "completed",
    )
    .limit(1)
    .maybeSingle();

  if (
    diagnosticError
  ) {
    console.error(
      "Unable to resolve Diagnostic state",
      diagnosticError,
    );

    throw new Error(
      "Unable to resolve Diagnostic state",
    );
  }

  if (
    !completedDiagnostic
  ) {
    return redirect(
      "/diagnostic",
    );
  }

  // =======================================================
  // 3. Player ready
  // =======================================================

  return redirect(
    "/protected",
  );
}

export default function StartPage() {
  return (
    <Suspense
      fallback={
        <StartLoading />
      }
    >
      <StartContent />
    </Suspense>
  );
}