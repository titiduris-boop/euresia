"use client";

import { ProductIcon } from "@/components/brand/product-icon";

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
    <Card className={variant === "home" ? "home-session-card rounded-card bg-elevated shadow-elevated h-full" : undefined}>
      <CardHeader className={variant === "home" ? "space-y-1 p-5 pb-3 lg:p-8 lg:pb-4" : undefined}>
        <CardTitle className="text-2xl sm:text-3xl">
          <h2 className={variant === "home" ? "flex items-center gap-4 text-2xl font-extrabold leading-tight lg:text-[34px]" : undefined}>
            {variant === "home" ? <span className="home-session-icon inline-flex size-16 shrink-0 items-center justify-center rounded-control"><ProductIcon name="mission" sizes="64px" className="size-16" /></span> : "⚡ "}
            <span><span className="euresia-eyebrow block text-xs">Mission du jour</span>Ta session du jour</span>
          </h2>
        </CardTitle>

        <CardDescription className={variant === "home" ? "sr-only" : undefined}>
          Une courte session
        </CardDescription>
      </CardHeader>

      <CardContent className={variant === "home" ? "flex flex-col gap-3 p-5 pt-0 text-sm leading-[1.45] lg:p-8 lg:pt-0 lg:gap-4" : "space-y-5"}>
        <p className={variant === "home" ? "max-w-sm text-muted-foreground lg:text-base" : "text-muted-foreground"}>
          Une session adaptée à ce que
          tu dois consolider, apprendre
          ou découvrir maintenant.
        </p>

        <p className={variant === "home" ? "text-xs leading-snug text-muted-foreground" : "text-sm text-muted-foreground"}>{hasActiveSession ? "Ta session en cours t’attend. Tu reprendras la mission à poursuivre." : "Si une session est déjà en cours, elle sera reprise automatiquement."}</p>

        {error && (
          <p role="alert" className="text-sm font-medium text-foreground">
            {error}
          </p>
        )}

        <Button
          className={variant === "home" ? "h-11 min-h-11 w-full py-2 text-base lg:h-14 lg:mt-2" : "min-h-12 w-full text-base"}
          size={variant === "home" ? "default" : "lg"}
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
