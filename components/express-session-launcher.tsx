"use client";

import {
  useState,
} from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type ExpressPlan = {
  learningSessionId: string;
  sessionSlotId: string;

  missionId: string;
  missionTitle: string;

  intention:
    | "consolidation"
    | "progression"
    | "discovery"
    | "surprise";

  selectionReason: string;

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
          "/api/sessions/express/start",
          {
            method: "POST",
          },
        );

      const data =
        (await response.json()) as
          | ExpressPlan
          | {
              error?: string;
            };

      if (!response.ok) {
        throw new Error(
          "error" in data &&
            data.error
            ? data.error
            : "Impossible de préparer la session",
        );
      }

      const plan =
        data as ExpressPlan;

      window.location.href =
        `/missions/${plan.missionId}`;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de préparer la session",
      );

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