"use client";

import Link from "next/link";
import { ExpressSessionSummary } from "@/components/express-session-summary";
import { type ExpressMissionSummary } from "@/lib/learning/express-session-presentation";
import type { ExpressSessionRewards } from "@/lib/gamification/express-session-rewards-v1";
import type { ExpressGameplaySummaryV2 } from "@/lib/gamification/mission-gameplay-v2";
import { Award, Flame, Sparkles } from "lucide-react";
import { RewardCelebrationHostV1 } from "@/components/rewards/reward-celebration-host-v1";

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
  gameplay: ExpressGameplaySummaryV2;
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
    const medalLabel = completion.gameplay.medal === "gold" ? "Or" : completion.gameplay.medal === "silver" ? "Argent" : completion.gameplay.medal === "bronze" ? "Bronze" : "Mission accomplie";

    return (
      <>
      <RewardCelebrationHostV1 />
      <Card className={`w-full ${completion.gameplay.medal ? `gameplay-medal-${completion.gameplay.medal}` : ""}`}>
        <CardHeader>
          <CardDescription>
            SESSION TERMINÉE
          </CardDescription>

          <CardTitle className="text-3xl">
            Session terminée
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-6">
          <section aria-label="Score de session" className="rounded-2xl border bg-gradient-to-br from-background to-muted/60 p-5 text-center sm:p-7">
            <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-full border bg-background"><Award aria-hidden="true" className="size-8" /></div>
            <p className="font-semibold tracking-wide">{medalLabel}</p>
            {completion.gameplay.perfect && <p className="text-sm font-medium">Sans-faute</p>}
            <p className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">{completion.gameplay.score.toLocaleString("fr-FR")} <span className="text-lg font-semibold">pts</span></p>
            <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm"><span>{completion.correctAnswers} / {completion.totalAnswers} bonnes réponses</span><span>{completion.gameplay.accuracy} % de précision</span><span>Meilleur combo x{completion.gameplay.bestCombo}</span></div>
          </section>

          <section aria-labelledby="session-rewards-title" className="space-y-3 rounded-lg border p-4">
            <h2 id="session-rewards-title" className="font-semibold">Récompenses</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><h3 className="text-sm text-muted-foreground">XP gagnés</h3><p className="mt-1 text-xl font-semibold"><Sparkles aria-hidden="true" className="mr-1 inline size-4" />+{completion.xpAwarded} XP</p></div>
              <div><h3 className="text-sm text-muted-foreground">Points de Ligue</h3>{completion.leaguePointsAwarded > 0 ? <p className="mt-1 text-xl font-semibold">+{completion.leaguePointsAwarded} pts</p> : <p className="mt-1 text-sm">Tu as gagné tous les points disponibles aujourd’hui.</p>}</div>
              <div><h3 className="text-sm text-muted-foreground">Série</h3><p className="mt-1 font-semibold"><Flame aria-hidden="true" className="mr-1 inline size-4" />{completion.streak.currentStreak} jour{completion.streak.currentStreak > 1 ? "s" : ""}</p></div>
              <div><h3 className="text-sm text-muted-foreground">Niveau {completion.playerProgress.level}</h3><p className="mt-1 text-sm">{completion.totalXp} XP · encore {completion.playerProgress.xpRemaining} XP</p><div role="progressbar" aria-label="Progression vers le prochain niveau" aria-valuemin={0} aria-valuemax={completion.playerProgress.xpNeededForLevel} aria-valuenow={completion.playerProgress.xpIntoLevel} className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-foreground transition-[width] motion-reduce:transition-none" style={{ width: `${completion.playerProgress.progress * 100}%` }} /></div></div>
            </div>
          </section>

          <ExpressSessionSummary missions={completion.missions} />
          <div className="grid gap-3 sm:grid-cols-2"><Button className="min-h-11" size="lg" onClick={() => router.push("/express")}>Nouvelle session</Button><Button className="min-h-11" variant="outline" size="lg" onClick={() => router.push("/protected")}>Retour à l&apos;accueil</Button></div>
        </CardContent>
      </Card>
      </>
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
