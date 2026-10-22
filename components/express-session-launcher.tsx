"use client";

import { ProductIcon } from "@/components/brand/product-icon";
import {
  beginMissionLaunchMeasurementV1,
  recordMissionLaunchStageV1,
  recordMissionLaunchResumedV1,
  forwardMissionLaunchDiagnosticV1,
  recordMissionLaunchFallbackV1,
} from "@/components/mission-launch-diagnostics-v1";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  useState,
  useRef,
  useEffect,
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
  slots?: Array<{ position: number; missionId: string; status: string }>;
};

export function ExpressSessionLauncher({ variant = "default", hasActiveSession = false }: { variant?: "default" | "home"; hasActiveSession?: boolean }) {
  const router = useRouter();
  const launchPending = useRef(false);
  const navigationTimeout = useRef<number | null>(null);
  const [destination, setDestination] = useState<string | null>(null);
  useEffect(() => () => {
    if (navigationTimeout.current !== null) window.clearTimeout(navigationTimeout.current);
  }, []);
  const [stage, setStage] = useState<"planning" | "opening" | "navigating" | null>(null);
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

  function openMission(url: string) {
    // In this isolated preview, try client-side navigation to avoid reloading
    // Next.js, React, fonts and the entire app shell on every mission.
    // A prior pure router.replace attempt occasionally stayed on the launcher:
    // retain an unconditional native fallback if this component never unmounts.
    const fastNavigation = process.env.NEXT_PUBLIC_EURESIA_FAST_NAVIGATION === "1";
    url = forwardMissionLaunchDiagnosticV1(url, fastNavigation ? "spa" : "document");
    setDestination(url);
    setStage("navigating");

    if (fastNavigation) {
      navigationTimeout.current = window.setTimeout(() => {
        // Cleanup on successful navigation cancels this. Keep no stuck button.
        recordMissionLaunchFallbackV1();
        window.location.replace(url);
      }, 4_500);
      try {
        router.replace(url);
      } catch (error) {
        console.error("Mission client navigation failed; using native fallback", error);
        if (navigationTimeout.current !== null) window.clearTimeout(navigationTimeout.current);
        recordMissionLaunchFallbackV1();
        window.location.replace(url);
      }
      return;
    }

    // Stable native path remains the default outside the controlled preview.
    navigationTimeout.current = window.setTimeout(() => {
      launchPending.current = false;
      setIsLoading(false);
      setStage(null);
      setError("L'ouverture prend trop de temps. Utilise le lien direct ci-dessous ou réessaie.");
    }, 8_000);
    window.location.replace(url);
  }

  async function startSession() {
    if (launchPending.current) return;
    launchPending.current = true;
    if (navigationTimeout.current !== null) {
      window.clearTimeout(navigationTimeout.current);
      navigationTimeout.current = null;
    }
    setDestination(null);
    setIsLoading(true);
    setStage("planning");
    setError(null);
    beginMissionLaunchMeasurementV1();

    try {
      const expressBeganAt = performance.now();
      const response = await fetch("/api/sessions/express-v1", {
        method: "POST",
        signal: AbortSignal.timeout(20_000),
      });
      recordMissionLaunchStageV1("express", performance.now() - expressBeganAt, response.headers.get("Server-Timing"));
      if (!response.ok) throw new Error("Session Express unavailable");
      const session = await response.json() as ExpressSessionResponse;
      if (typeof session.sessionId !== "string" || !session.sessionId) {
        throw new Error("Invalid Express session");
      }

      recordMissionLaunchResumedV1(session.resumed);

      // The newly persisted plan's first slot is authoritative for a NEW session:
      // the mission page and /mission-runs/start revalidate ownership, order and
      // version. No speculative creation, prefetch or GET mutation.
      const first = session.slots?.find(slot => slot.position === 1);
      if (!session.resumed && first?.status === "pending" && typeof first.missionId === "string") {
        openMission(`/missions/${encodeURIComponent(first.missionId)}?sessionId=${encodeURIComponent(session.sessionId)}`);
        return;
      }

      // Existing sessions must reconcile persisted runs with slots via /next.
      setStage("opening");
      const nextBeganAt = performance.now();
      const nextResponse = await fetch("/api/sessions/express-v1/next", {
        method: "POST",
        signal: AbortSignal.timeout(20_000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: session.sessionId }),
      });
      recordMissionLaunchStageV1("next", performance.now() - nextBeganAt, nextResponse.headers.get("Server-Timing"));
      if (!nextResponse.ok) throw new Error("Unable to resume Express session");
      const next = await nextResponse.json() as { completed: boolean; mission?: { id: string } };
      if (!next.completed && typeof next.mission?.id !== "string") {
        throw new Error("Invalid next Mission");
      }
      openMission(next.completed
        ? `/express/continue?sessionId=${encodeURIComponent(session.sessionId)}`
        : `/missions/${encodeURIComponent(next.mission!.id)}?sessionId=${encodeURIComponent(session.sessionId)}`);
    } catch (err) {
      console.error("Unable to prepare Express session", err);
      setError("Impossible de préparer la session. Réessaie dans un instant.");
      setStage(null);
      launchPending.current = false;
      setIsLoading(false);
    }
  }

  return (
    <Card className={variant === "home" ? "home-session-card rounded-card bg-elevated shadow-elevated lg:grid lg:min-h-[184px] lg:grid-cols-[minmax(0,1fr)_180px] xl:grid-cols-[minmax(0,1fr)_200px] lg:items-center lg:gap-x-4 lg:gap-y-1 lg:p-4" : undefined}>
      <CardHeader className={variant === "home" ? "space-y-1 p-4 pb-2 lg:col-start-1 lg:row-start-1 lg:p-0" : undefined}>
        <CardTitle className="text-2xl sm:text-3xl">
          <h2 className={variant === "home" ? "flex items-center gap-3 text-xl font-extrabold leading-tight lg:text-[23px]" : undefined}>
            {variant === "home" ? <span className="home-session-icon inline-flex size-10 shrink-0 items-center justify-center rounded-control"><ProductIcon name="mission" sizes="40px" className="size-10" /></span> : "⚡ "}
            <span><span className="euresia-eyebrow block text-xs">SESSION EXPRESS</span>Ta session Express</span>
          </h2>
        </CardTitle>

        <CardDescription className={variant === "home" ? "sr-only" : undefined}>
          Quelques minutes pour apprendre
        </CardDescription>
      </CardHeader>

      <CardContent className={variant === "home" ? "flex flex-col gap-2 p-4 pt-0 text-sm leading-[1.45] lg:contents" : "space-y-5"}>
        <div className="space-y-2">
          <p className={variant === "home" ? "hidden max-w-sm text-muted-foreground lg:block lg:text-sm" : "text-muted-foreground"}>
            Quelques minutes pour revoir, consolider ou découvrir ce qui compte aujourd’hui.
          </p>

          <p className={variant === "home" ? "hidden text-xs leading-snug text-muted-foreground lg:block" : "text-sm text-muted-foreground"}>{hasActiveSession ? "Tu as déjà commencé. Reprends là où tu t’es arrêté." : null}</p>
        </div>

        <div className={variant === "home" ? "home-session-action flex flex-col gap-2 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:justify-center" : "space-y-3"}>
          {variant === "home" && hasActiveSession && <span className="hidden self-center rounded-control border border-card-border bg-card px-3 py-1 text-xs font-semibold lg:inline-flex">En cours</span>}
          {error && (
            <p role="alert" className="text-sm font-medium text-foreground">
              {error}
            </p>
          )}

          <Button
            className={variant === "home" ? "h-11 min-h-11 w-full py-2 text-sm sm:text-base" : "min-h-12 w-full text-base"}
            size={variant === "home" ? "default" : "lg"}
            disabled={isLoading}
            aria-busy={isLoading}
            onClick={() => {
              void startSession();
            }}
          >
            {isLoading ? (
              <span className="inline-flex items-center justify-center gap-2">
                <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
                {stage === "planning" ? "Préparation du parcours…" : stage === "opening" ? "Chargement de la mission…" : "Ouverture…"}
              </span>
            ) : hasActiveSession ? "Reprendre" : "Commencer"}
          </Button>
          {isLoading && (
            <p role="status" aria-live="polite" className="text-center text-xs text-muted-foreground">
              {stage === "planning" ? "Sélection des connaissances adaptées à ton niveau" : stage === "opening" ? "Création de ta mission et récupération du parcours" : "Ta mission arrive…"}
            </p>
          )}
          {process.env.NEXT_PUBLIC_EURESIA_PERF_DIAGNOSTICS === "1" && (
            <p className="text-center text-xs text-muted-foreground" data-testid="mission-perf-active">
              Mode diagnostic actif : les mesures seront visibles pendant le chargement de la mission.
            </p>
          )}
          {destination && (
            <a href={destination} className="block text-center text-sm font-semibold text-brand-link underline underline-offset-4">
              Ouvrir directement ma mission
            </a>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
