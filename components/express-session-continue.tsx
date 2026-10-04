"use client";

import Link from "next/link";
import { ExpressSessionSummary } from "@/components/express-session-summary";
import { type ExpressMissionSummary } from "@/lib/learning/express-session-presentation";
import type { ExpressSessionRewards } from "@/lib/gamification/express-session-rewards-v1";

import {
  useEffect,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  Button,
} from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type ExpressInProgressResponse = {
  sessionId: string;

  sessionStatus:
    "in_progress";

  engineVersion: string;

  completed: false;

  completedSlots: number;
  totalSlots: number;

  currentSlot: {
    id: string;
    position: number;
    intention: string;
    status: string;
  };

  mission: {
    id: string;
    slug: string;
    title: string;

    description:
      string | null;

    estimatedDurationSeconds:
      number;
  };

  missionRun: {
    id: string;
    status: string;

    startedAt:
      string | null;

    resumed: boolean;
  };
};

type ExpressCompletedResponse = ExpressSessionRewards & {
  missions: ExpressMissionSummary[];
  leaguePointsAwarded: number;
  sessionId: string;

  sessionStatus:
    "completed";

  engineVersion: string;

  completed: true;

  completedAt: string;

  completedSlots: number;
  totalSlots: number;

  correctAnswers: number;
  totalAnswers: number;

  currentSlot: null;
};

type ExpressNextResponse =
  | ExpressInProgressResponse
  | ExpressCompletedResponse;

type Props = {
  sessionId: string;
};

export function ExpressSessionContinue({
  sessionId,
}: Props) {
  const router =
    useRouter();

  const [
    completion,
    setCompletion,
  ] =
    useState<ExpressCompletedResponse | null>(
      null,
    );

  const [
    error,
    setError,
  ] =
    useState<string | null>(
      null,
    );

  const [
    retryToken,
    setRetryToken,
  ] =
    useState(0);

  useEffect(() => {
    let cancelled =
      false;

    async function advanceSession() {
      setError(
        null,
      );

      try {
        const response =
          await fetch(
            "/api/sessions/express-v1/next",
            {
              method:
                "POST",
              signal: AbortSignal.timeout(20_000),

              headers: {
                "Content-Type":
                  "application/json",
              },

              body:
                JSON.stringify({
                  sessionId,
                }),
            },
          );

        const data =
          (await response.json()) as
            | ExpressNextResponse
            | {
                error?: string;
              };

        if (!response.ok) {
          throw new Error(
            "Impossible de poursuivre la session. Réessaie dans un instant.",
          );
        }

        if (
          cancelled
        ) {
          return;
        }

        const next =
          data as ExpressNextResponse;

        if (
          next.completed
        ) {
          setCompletion(
            next,
          );

          return;
        }

        router.replace(
          `/missions/${next.mission.id}?sessionId=${encodeURIComponent(
            sessionId,
          )}`,
        );
      } catch (err) {
        if (
          cancelled
        ) {
          return;
        }

        console.error("Unable to continue Express session", err);
        setError("Impossible de poursuivre la session. Réessaie dans un instant.");
      }
    }

    void advanceSession();

    return () => {
      cancelled =
        true;
    };
  }, [
    sessionId,
    retryToken,
    router,
  ]);

  if (
    completion
  ) {
    const successRate =
      completion.totalAnswers >
      0
        ? Math.round(
            (
              completion.correctAnswers /
              completion.totalAnswers
            ) *
              100,
          )
        : 0;

    return (
      <Card>
        <CardHeader>
          <CardDescription>
            Session Express terminée
          </CardDescription>

          <CardTitle className="text-3xl">
            ⚡ Session terminée
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-6">
          <p className="text-muted-foreground">
            Tu as terminé les{" "}
            {completion.totalSlots}{" "}
            missions de ta session.
          </p>

          <ExpressSessionSummary missions={completion.missions} />

          <section aria-labelledby="session-xp-title" className="rounded-lg border p-4">
            <h2 id="session-xp-title" className="text-sm text-muted-foreground">XP gagnés pendant cette session</h2>
            <p className="mt-1 text-2xl font-semibold">+{completion.xpAwarded} XP</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Les XP reflètent ton activité. Le score de culture estime tes connaissances.
            </p>
          </section>

          <section aria-labelledby="session-league-title" className="rounded-lg border p-4">
            <h2 id="session-league-title" className="text-sm text-muted-foreground">Points de ligue de cette session</h2>
            {completion.leaguePointsAwarded > 0 ? (
              <p className="mt-1 text-xl font-semibold">+{completion.leaguePointsAwarded} pts</p>
            ) : (
              <p className="mt-2 text-sm">Tu as gagné tous les points de ligue disponibles aujourd’hui.</p>
            )}
          </section>

          <section aria-labelledby="session-streak-title" className="space-y-1">
            <h2 id="session-streak-title" className="font-medium">Ta régularité</h2>
            <p className="text-sm text-muted-foreground">
              🔥 {completion.streak.currentStreak} jour{completion.streak.currentStreak > 1 ? "s" : ""} de série quotidienne
            </p>
          </section>

          <section aria-labelledby="session-level-title" className="space-y-2">
            <h2 id="session-level-title" className="font-medium">Niveau {completion.playerProgress.level}</h2>
            <p className="text-sm text-muted-foreground">
              {completion.totalXp} XP gagnés · Encore {completion.playerProgress.xpRemaining} XP avant le prochain niveau
            </p>
            <div
              role="progressbar"
              aria-label="Progression vers le prochain niveau"
              aria-valuemin={0}
              aria-valuemax={completion.playerProgress.xpNeededForLevel}
              aria-valuenow={completion.playerProgress.xpIntoLevel}
              className="h-2 overflow-hidden rounded-full bg-muted"
            >
              <div className="h-full bg-foreground" style={{ width: `${completion.playerProgress.progress * 100}%` }} />
            </div>
          </section>

          <details className="text-sm text-muted-foreground">
            <summary className="min-h-11 cursor-pointer py-3">Bilan des réponses</summary>
            <p className="mt-2">{completion.correctAnswers} sur {completion.totalAnswers} réponses correctes · {successRate}% de réussite</p>
          </details>

          <Button
            className="min-h-11 w-full whitespace-normal h-auto"
            size="lg"
            onClick={() => {
              router.push(
                "/protected",
              );
            }}
          >
            Retour à l&apos;accueil
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (
    error
  ) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>
            Impossible de poursuivre
            la session
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-5">
          <p role="alert" className="text-sm text-red-500">
            {error}
          </p>

          <Button
            className="min-h-11 w-full whitespace-normal h-auto"
            onClick={() => {
              setError(null);
              setRetryToken(
                (value) =>
                  value + 1,
              );
            }}
          >
            Réessayer
          </Button>
          <Link className="progression-link" href="/protected">Retour à l’accueil</Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardDescription>
          Session Express
        </CardDescription>

        <CardTitle>
          Préparation de la prochaine
          mission...
        </CardTitle>
      </CardHeader>

      <CardContent>
        <p className="text-sm text-muted-foreground">
          Ta prochaine mission arrive…
        </p>
      </CardContent>
    </Card>
  );
}
