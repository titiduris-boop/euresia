import {
  Suspense,
} from "react";

import {
  redirect,
} from "next/navigation";

import {
  ExpressSessionLauncher,
} from "@/components/express-session-launcher";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  getPlayerLevelProgress,
} from "@/lib/gamification/player-level-v0";

import {
  createClient,
} from "@/lib/supabase/server";

function HomeLoading() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-5 py-10">
      <p className="text-sm text-muted-foreground">
        Chargement de ton profil...
      </p>
    </main>
  );
}

function getRatingStatusLabel(
  status:
    | "initial_estimate"
    | "established",
) {
  if (
    status ===
    "established"
  ) {
    return "Niveau établi";
  }

  return "Estimation initiale";
}

async function HomeContent() {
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
// =======================================================
// Entry flow guard
// =======================================================

const {
  data: onboardingState,
  error: onboardingStateError,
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
  onboardingStateError
) {
  throw new Error(
    "Unable to load onboarding state",
  );
}

if (
  !onboardingState?.completed_at
) {
  redirect(
    "/onboarding",
  );
}

const {
  data: completedDiagnostic,
  error: completedDiagnosticError,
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
  completedDiagnosticError
) {
  throw new Error(
    "Unable to load Diagnostic state",
  );
}

if (
  !completedDiagnostic
) {
  redirect(
    "/diagnostic",
  );
}
  // =======================================================
  // Load Home data
  // =======================================================

  const [
    xpResult,
    streakResult,
    knowledgeStatesResult,
    globalRatingResult,
    domainRatingsResult,
    domainsResult,
  ] = await Promise.all([
    // XP

    supabase
      .from("xp_events")
      .select("amount")
      .eq(
        "user_id",
        user.id,
      ),

    // Streak

    supabase
      .from("user_streaks")
      .select(`
        current_streak,
        longest_streak,
        last_active_date
      `)
      .eq(
        "user_id",
        user.id,
      )
      .maybeSingle(),

    // Knowledge states

    supabase
      .from(
        "user_knowledge_states",
      )
      .select(`
        current_state
      `)
      .eq(
        "user_id",
        user.id,
      ),

    // Global Knowledge Rating

    supabase
      .from(
        "user_global_ratings",
      )
      .select(`
        rating,
        confidence,
        evidence_count,
        estimate_status
      `)
      .eq(
        "user_id",
        user.id,
      )
      .maybeSingle(),

    // Domain Knowledge Ratings

    supabase
      .from(
        "user_domain_ratings",
      )
      .select(`
        domain_id,
        rating,
        confidence,
        evidence_count,
        estimate_status
      `)
      .eq(
        "user_id",
        user.id,
      ),

    // 7 product Domains

    supabase
      .from("domains")
      .select(`
        id,
        name,
        slug,
        sort_order
      `)
      .eq(
        "is_active",
        true,
      )
      .order(
        "sort_order",
        {
          ascending: true,
        },
      ),
  ]);

  // =======================================================
  // XP + Player level
  // =======================================================

  const xpEvents =
    xpResult.data ?? [];

  const totalXp =
    xpEvents.reduce(
      (
        total,
        event,
      ) =>
        total +
        Number(
          event.amount,
        ),
      0,
    );

  const playerProgress =
    getPlayerLevelProgress(
      totalXp,
    );

  // =======================================================
  // Streak
  // =======================================================

  const streak =
    streakResult.data;

  const currentStreak =
    streak?.current_streak ??
    0;

  const longestStreak =
    streak?.longest_streak ??
    0;

  // =======================================================
  // Knowledge states
  // =======================================================

  const states =
    knowledgeStatesResult.data ??
    [];

  const learningCount =
    states.filter(
      (state) =>
        state.current_state ===
        "learning",
    ).length;

  const fragileCount =
    states.filter(
      (state) =>
        state.current_state ===
        "fragile",
    ).length;

  const masteredCount =
    states.filter(
      (state) =>
        state.current_state ===
        "mastered",
    ).length;

  // =======================================================
  // Knowledge Rating
  // =======================================================

  const globalRating =
    globalRatingResult.data;

  const domainRatings =
    domainRatingsResult.data ??
    [];

  const domains =
    domainsResult.data ??
    [];

  const domainRatingMap =
    new Map(
      domainRatings.map(
        (rating) => [
          rating.domain_id,
          rating,
        ],
      ),
    );

  const ratedDomainCount =
    domains.filter(
      (domain) =>
        domainRatingMap.has(
          domain.id,
        ),
    ).length;

  const globalRatingValue =
    globalRating
      ? Math.round(
          Number(
            globalRating.rating,
          ),
        )
      : null;

  const globalProgress =
    globalRatingValue !== null
      ? Math.min(
          100,
          Math.max(
            0,
            globalRatingValue /
              10,
          ),
        )
      : 0;

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-5 py-10">
      <div className="space-y-8">

        {/* ===============================================
            Header
        =============================================== */}

        <div>
          <p className="text-sm text-muted-foreground">
            Culture Point G
          </p>

          <h1 className="mt-1 text-4xl font-bold tracking-tight">
            Fais monter ton niveau.
          </h1>

          <p className="mt-3 max-w-xl text-muted-foreground">
            Ta progression en culture
            générale, construite session
            après session.
          </p>
        </div>

        {/* ===============================================
            Player stats
        =============================================== */}

        <div className="grid gap-4 sm:grid-cols-2">

          {/* Player level */}

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-medium text-muted-foreground">
                Niveau joueur
              </CardTitle>
            </CardHeader>

            <CardContent>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-4xl font-bold">
                    {
                      playerProgress.level
                    }
                  </p>

                  <p className="mt-1 text-sm text-muted-foreground">
                    {
                      playerProgress.totalXp
                    }{" "}
                    XP au total
                  </p>
                </div>

                <p className="text-sm text-muted-foreground">
                  Encore{" "}
                  {
                    playerProgress.xpRemaining
                  }{" "}
                  XP
                </p>
              </div>

              <div className="mt-5 h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-foreground"
                  style={{
                    width: `${
                      playerProgress.progress *
                      100
                    }%`,
                  }}
                />
              </div>

              <p className="mt-2 text-xs text-muted-foreground">
                {
                  playerProgress.xpIntoLevel
                }
                {" / "}
                {
                  playerProgress.xpNeededForLevel
                }
                {" XP"}
              </p>
            </CardContent>
          </Card>

          {/* Streak */}

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-medium text-muted-foreground">
                Série quotidienne
              </CardTitle>
            </CardHeader>

            <CardContent>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-4xl font-bold">
                    🔥{" "}
                    {
                      currentStreak
                    }
                  </p>

                  <p className="mt-1 text-sm text-muted-foreground">
                    {currentStreak ===
                    1
                      ? "jour"
                      : "jours"}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-sm text-muted-foreground">
                    Record
                  </p>

                  <p className="text-2xl font-semibold">
                    {
                      longestStreak
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ===============================================
            Knowledge Rating
        =============================================== */}

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-4">

              <div>
                <p className="text-sm text-muted-foreground">
                  Knowledge Rating
                </p>

                <CardTitle className="mt-1 text-4xl">
                  {globalRatingValue !==
                  null
                    ? globalRatingValue
                    : "—"}
                </CardTitle>
              </div>

              {globalRating && (
                <div className="text-right">
                  <p className="text-sm font-medium">
                    {getRatingStatusLabel(
                      globalRating.estimate_status as
                        | "initial_estimate"
                        | "established",
                    )}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {
                      ratedDomainCount
                    }
                    {" / "}
                    {
                      domains.length
                    }
                    {" domaines évalués"}
                  </p>
                </div>
              )}

            </div>
          </CardHeader>

          <CardContent className="space-y-6">

            {globalRating ? (
              <>
                {/* Global 0 -> 1000 */}

                <div>
                  <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                    <span>
                      0
                    </span>

                    <span>
                      1000
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-foreground transition-all"
                      style={{
                        width: `${globalProgress}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Domain Ratings */}

                <div className="space-y-2">

                  <p className="text-sm font-medium">
                    Par domaine
                  </p>

                  <div className="divide-y rounded-xl border">

                    {domains.map(
                      (domain) => {
                        const rating =
                          domainRatingMap.get(
                            domain.id,
                          );

                        const ratingValue =
                          rating
                            ? Math.round(
                                Number(
                                  rating.rating,
                                ),
                              )
                            : null;

                        return (
                          <div
                            key={
                              domain.id
                            }
                            className="flex items-center justify-between gap-4 px-4 py-3"
                          >
                            <div>
                              <p className="font-medium">
                                {
                                  domain.name
                                }
                              </p>

                              <p className="text-xs text-muted-foreground">
                                {rating
                                  ? getRatingStatusLabel(
                                      rating.estimate_status as
                                        | "initial_estimate"
                                        | "established",
                                    )
                                  : "Pas encore estimé"}
                              </p>
                            </div>

                            <p className="text-lg font-semibold tabular-nums">
                              {ratingValue ??
                                "—"}
                            </p>
                          </div>
                        );
                      },
                    )}

                  </div>
                </div>

                {globalRating.estimate_status ===
                  "initial_estimate" && (
                  <p className="text-sm text-muted-foreground">
                    Ton rating va devenir
                    plus précis à mesure que
                    Culture Point G observe
                    tes connaissances dans
                    davantage de domaines.
                  </p>
                )}
              </>
            ) : (
              <div className="rounded-xl border p-5">
                <p className="font-medium">
                  Ton niveau n'est pas encore
                  estimé.
                </p>

                <p className="mt-2 text-sm text-muted-foreground">
                  Joue une session pour
                  commencer à construire ton
                  Knowledge Rating.
                </p>
              </div>
            )}

          </CardContent>
        </Card>

        {/* ===============================================
            Main CTA
        =============================================== */}

        <ExpressSessionLauncher />

        {/* ===============================================
            Knowledge mastery
        =============================================== */}

        <Card>
          <CardHeader>
            <CardTitle>
              Ma connaissance
            </CardTitle>
          </CardHeader>

          <CardContent>
            {states.length === 0 ? (
              <p className="text-muted-foreground">
                Joue ta première session
                pour commencer à construire
                ton profil de connaissance.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3">

                <div className="rounded-xl border p-4">
                  <p className="text-sm text-muted-foreground">
                    Maîtrisé
                  </p>

                  <p className="mt-2 text-2xl font-semibold">
                    🟢{" "}
                    {
                      masteredCount
                    }
                  </p>
                </div>

                <div className="rounded-xl border p-4">
                  <p className="text-sm text-muted-foreground">
                    Fragile
                  </p>

                  <p className="mt-2 text-2xl font-semibold">
                    🟡{" "}
                    {
                      fragileCount
                    }
                  </p>
                </div>

                <div className="rounded-xl border p-4">
                  <p className="text-sm text-muted-foreground">
                    En apprentissage
                  </p>

                  <p className="mt-2 text-2xl font-semibold">
                    🔵{" "}
                    {
                      learningCount
                    }
                  </p>
                </div>

              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </main>
  );
}

export default function ProtectedPage() {
  return (
    <Suspense
      fallback={
        <HomeLoading />
      }
    >
      <HomeContent />
    </Suspense>
  );
}