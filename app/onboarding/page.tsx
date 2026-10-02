import {
  Suspense,
} from "react";

import {
  redirect,
} from "next/navigation";

import {
  OnboardingFlow,
} from "@/components/onboarding-flow";

import {
  createClient,
} from "@/lib/supabase/server";

function OnboardingLoading() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center px-5 py-10">
      <p className="text-sm text-muted-foreground">
        Préparation de ton profil...
      </p>
    </main>
  );
}

async function OnboardingContent() {
  const supabase =
    await createClient();

  const {
    data: { user },
  } =
    await supabase.auth.getUser();

  if (!user) {
    redirect(
      "/auth/login",
    );
  }

  const [
    domainsResult,
    onboardingResult,
    preferencesResult,
  ] =
    await Promise.all([
      supabase
        .from("domains")
        .select(`
          id,
          name,
          sort_order
        `)
        .eq(
          "is_active",
          true,
        )
        .order(
          "sort_order",
          {
            ascending:
              true,
          },
        ),

      supabase
        .from(
          "user_onboarding_profiles",
        )
        .select(`
          motivation,
          completed_at
        `)
        .eq(
          "user_id",
          user.id,
        )
        .maybeSingle(),

      supabase
        .from(
          "user_domain_preferences",
        )
        .select(`
          domain_id,
          position
        `)
        .eq(
          "user_id",
          user.id,
        )
        .order(
          "position",
          {
            ascending:
              true,
          },
        ),
    ]);

  if (
    domainsResult.error
  ) {
    console.error(
      "Unable to load Domains",
      domainsResult.error,
    );

    throw new Error(
      "Unable to load Domains",
    );
  }

  if (
    onboardingResult.error
  ) {
    console.error(
      "Unable to load onboarding profile",
      onboardingResult.error,
    );

    throw new Error(
      "Unable to load onboarding profile",
    );
  }

  if (
    preferencesResult.error
  ) {
    console.error(
      "Unable to load Domain preferences",
      preferencesResult.error,
    );

    throw new Error(
      "Unable to load Domain preferences",
    );
  }

  if (onboardingResult.data?.completed_at) redirect("/auth/continue");

  const domains =
    (
      domainsResult.data ??
      []
    ).map(
      (domain) => ({
        id:
          domain.id,

        name:
          domain.name,
      }),
    );

  const initialFavoriteDomainIds =
    (
      preferencesResult.data ??
      []
    ).map(
      (preference) =>
        preference.domain_id,
    );

  return (
    <OnboardingFlow
      domains={
        domains
      }
      initialMotivation={
        onboardingResult.data
          ?.motivation ??
        null
      }
      initialFavoriteDomainIds={
        initialFavoriteDomainIds
      }
    />
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <OnboardingLoading />
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}