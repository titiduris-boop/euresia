"use client";

import {
  useState,
  useRef,
} from "react";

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

type ExpressSessionResponse = {
  sessionId: string;
  status: string;
  engineVersion: string;
  resumed: boolean;
};

export function ExpressSessionLauncher({ variant = "default", hasActiveSession = false }: { variant?: "default" | "home"; hasActiveSession?: boolean }) {
  const launchPending = useRef(false);
  const [
    isLoading,
    setIsLoading,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState<
    string | null
  >(null);

  async function startSession() {
    if (launchPending.current) {
      return;
    }

    launchPending.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const response =
        await fetch(
          "/api/sessions/express-v1",
          {
            method: "POST",
            signal: AbortSignal.timeout(20_000),
          },
        );

      const data =
        (await response.json()) as
          | ExpressSessionResponse
          | {
              error?: string;
            };

      if (!response.ok) {
        throw new Error(
          "Impossible de préparer la session. Réessaie dans un instant.",
        );
      }

      const session =
        data as ExpressSessionResponse;

      // Replace the launcher so Back cannot restore its loading state from bfcache.
      window.location.replace(
        `/express/continue?sessionId=${encodeURIComponent(
          session.sessionId,
        )}`,
      );
    } catch (err) {
      console.error("Unable to prepare Express session", err);
      setError("Impossible de préparer la session. Réessaie dans un instant.");

      launchPending.current = false;
      setIsLoading(false);
    }
  }

  return (
    <Card className={variant === "home" ? "home-session-card shadow-none" : undefined}>
      <CardHeader>
        <CardTitle className="text-2xl sm:text-3xl">
          <h2>⚡ Ta session du jour</h2>
        </CardTitle>

        <CardDescription>
          Une courte session
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <p className="text-muted-foreground">
          Une session adaptée à ce que
          tu dois consolider, apprendre
          ou découvrir maintenant.
        </p>

        <p className="text-sm text-muted-foreground">{hasActiveSession ? "Ta session en cours t’attend. Tu reprendras la mission à poursuivre." : "Si une session est déjà en cours, elle sera reprise automatiquement."}</p>

        {error && (
          <p role="alert" className="text-sm font-medium text-foreground">
            {error}
          </p>
        )}

        <Button
          className="min-h-12 w-full text-base"
          size="lg"
          disabled={isLoading}
          aria-busy={isLoading}
          onClick={() => {
            void startSession();
          }}
        >
          {isLoading
            ? "Préparation..."
            : hasActiveSession ? "Reprendre ma session" : "Jouer"}
        </Button>
      </CardContent>
    </Card>
  );
}
