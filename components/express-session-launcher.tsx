"use client";

import {
  useState,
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

export function ExpressSessionLauncher() {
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
    if (isLoading) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response =
        await fetch(
          "/api/sessions/express-v1",
          {
            method: "POST",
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

      setIsLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardDescription>
          Environ 3 minutes
        </CardDescription>

        <CardTitle className="text-3xl">
          ⚡ Ta session du jour
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-5">
        <p className="text-muted-foreground">
          Une session adaptée à ce que
          tu dois consolider, apprendre
          ou découvrir maintenant.
        </p>

        {error && (
          <p className="text-sm text-red-500">
            {error}
          </p>
        )}

        <Button
          className="w-full"
          size="lg"
          disabled={isLoading}
          onClick={() => {
            void startSession();
          }}
        >
          {isLoading
            ? "Préparation..."
            : "Jouer"}
        </Button>
      </CardContent>
    </Card>
  );
}
