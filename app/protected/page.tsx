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

  // -------------------------------------------------------
  // XP
  // -------------------------------------------------------

  const {
    data: xpEvents,
  } = await supabase
    .from("xp_events")
    .select("amount")
    .eq(
      "user_id",
      user.id,
    );

  const totalXp =
    (xpEvents ?? []).reduce(
      (total, event) =>
        total +
        Number(event.amount),
      0,
    );

  const playerProgress =
    getPlayerLevelProgress(
      totalXp,
    );

  // -------------------------------------------------------
  // Streak
  // -------------------------------------------------------

  const {
    data: streak,
  } = await supabase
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
    .maybeSingle();

  // -------------------------------------------------------
  // Knowledge states
  // -------------------------------------------------------

  const {
    data: knowledgeStates,
  } = await supabase
    .from(
      "user_knowledge_states",
    )
    .select(`
      current_state
    `)
    .eq(
      "user_id",
      user.id,
    );

  const states =
    knowledgeStates ?? [];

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

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-5 py-10">
      <div className="space-y-8">

        {/* Header */}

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

        {/* Player stats */}

        <div className="grid gap-4 sm:grid-cols-2">

          {/* Level */}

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
                    {playerProgress.totalXp} XP au total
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
                      streak?.current_streak ??
                      0
                    }
                  </p>

                  <p className="mt-1 text-sm text-muted-foreground">
                    {(streak?.current_streak ??
                      0) === 1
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
                      streak?.longest_streak ??
                      0
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main CTA */}

        <ExpressSessionLauncher />

        {/* Knowledge */}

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
                    {masteredCount}
                  </p>
                </div>

                <div className="rounded-xl border p-4">
                  <p className="text-sm text-muted-foreground">
                    Fragile
                  </p>

                  <p className="mt-2 text-2xl font-semibold">
                    🟡{" "}
                    {fragileCount}
                  </p>
                </div>

                <div className="rounded-xl border p-4">
                  <p className="text-sm text-muted-foreground">
                    En apprentissage
                  </p>

                  <p className="mt-2 text-2xl font-semibold">
                    🔵{" "}
                    {learningCount}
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