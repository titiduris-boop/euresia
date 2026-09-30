"use client";

import { ExpressSessionSummary } from "@/components/express-session-summary";
import { type ExpressMissionSummary } from "@/lib/learning/express-session-presentation";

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

type ExpressCompletedResponse = {
  missions: ExpressMissionSummary[];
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

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">
                Réponses
              </p>

              <p className="mt-1 text-2xl font-semibold">
                {
                  completion.correctAnswers
                }
                /
                {
                  completion.totalAnswers
                }
              </p>
            </div>

            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">
                Réussite
              </p>

              <p className="mt-1 text-2xl font-semibold">
                {successRate}%
              </p>
            </div>
          </div>

          <ExpressSessionSummary missions={completion.missions} />

          <Button
            className="w-full"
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
          <p className="text-sm text-red-500">
            {error}
          </p>

          <Button
            className="w-full"
            onClick={() => {
              setRetryToken(
                (value) =>
                  value + 1,
              );
            }}
          >
            Réessayer
          </Button>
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