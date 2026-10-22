"use client";

import { useEffect, useState } from "react";

/**
 * Diagnostic opt-in for the isolated Vercel performance preview.
 * Only anonymous durations are retained in sessionStorage for up to five minutes.
 * Never store player/session/run IDs, URLs, answers, cookies or tokens.
 */
const KEY = "euresia-mission-launch-diagnostics-v1";
const MAX_TRACE_AGE_MS = 5 * 60_000;

type Stage = "express" | "next" | "start" | "questions" | "combined";
type StageTiming = { clientMs: number; serverTiming: string | null };
type NavigationMode = "document" | "spa";
type LaunchTrace = {
  clickedAt: number | null;
  resumed?: boolean;
  navigatingAt?: number;
  navigationMode?: NavigationMode;
  stages: Partial<Record<Stage, StageTiming>>;
};
type DiagnosticPhase = "preparing" | "ready" | "error";

/**
 * The branch-scoped public flag survives Next.js redirects and auth.
 * The URL parameter remains a convenient opt-in outside this preview.
 */
export function missionLaunchDiagnosticsEnabledV1() {
  return typeof window !== "undefined" && (
    process.env.NEXT_PUBLIC_EURESIA_PERF_DIAGNOSTICS === "1"
    || new URLSearchParams(window.location.search).get("perf") === "1"
  );
}

function readTrace(): LaunchTrace | null {
  if (!missionLaunchDiagnosticsEnabledV1()) return null;
  try {
    const raw: unknown = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null");
    if (!raw || typeof raw !== "object") return null;
    const value = raw as LaunchTrace;
    if (!value.stages || typeof value.stages !== "object") return null;
    if (value.clickedAt !== null && (
      !Number.isFinite(value.clickedAt)
      || Date.now() - value.clickedAt > MAX_TRACE_AGE_MS
      || Date.now() < value.clickedAt
    )) return null;
    return value;
  } catch {
    return null;
  }
}

function writeTrace(trace: LaunchTrace) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(trace));
  } catch {
    // Browser privacy restrictions must not block gameplay.
  }
}

export function beginMissionLaunchMeasurementV1() {
  if (!missionLaunchDiagnosticsEnabledV1()) return;
  writeTrace({ clickedAt: Date.now(), stages: {} });
}

export function recordMissionLaunchStageV1(stage: Stage, clientMs: number, serverTiming: string | null) {
  if (!missionLaunchDiagnosticsEnabledV1()) return;
  // Even if the player entered a mission from a bookmark or after auth,
  // preserve API timings without inventing a click-to-ready measurement.
  const trace: LaunchTrace = readTrace() ?? { clickedAt: null, stages: {} };
  trace.stages[stage] = {
    clientMs: Math.max(0, Math.round(clientMs)),
    serverTiming: serverTiming?.slice(0, 320) ?? null,
  };
  writeTrace(trace);
}

export function recordMissionLaunchResumedV1(resumed: boolean) {
  const trace = readTrace();
  if (!trace) return;
  trace.resumed = resumed;
  writeTrace(trace);
}

export function forwardMissionLaunchDiagnosticV1(url: string, mode: NavigationMode = "document"): string {
  if (!missionLaunchDiagnosticsEnabledV1()) return url;
  const trace = readTrace();
  if (trace) {
    trace.navigatingAt = Date.now();
    trace.navigationMode = mode;
    writeTrace(trace);
  }
  // Legacy param kept for compatibility; the isolated preview also uses
  // NEXT_PUBLIC_EURESIA_PERF_DIAGNOSTICS, so the mode survives auth redirects.
  return url + (url.includes("?") ? "&" : "?") + "perf=1";
}

/** Called only if a client navigation times out and falls back to full document loading. */
export function recordMissionLaunchFallbackV1() {
  const trace = readTrace();
  if (!trace) return;
  trace.navigationMode = "document";
  writeTrace(trace);
}

const ms = (value: number | undefined) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.round(value) + " ms"
    : "non mesure";

function buildReport(trace: LaunchTrace | null, shownAt: number, phase: DiagnosticPhase): string {
  // NavigationTiming belongs to the current document: on a client transition it
  // refers to the *previous* home page, so never present it as mission timing.
  const isSpa = trace?.navigationMode === "spa";
  const navigation = isSpa ? undefined
    : performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  const stage = (name: Stage) => {
    const item = trace?.stages[name];
    if (!item) return name + " : non applicable / absent";
    return name + " : " + ms(item.clientMs)
      + (item.serverTiming ? " (serveur : " + item.serverTiming + ")" : "");
  };
  const clickedAt = typeof trace?.clickedAt === "number" ? trace.clickedAt : undefined;
  const navigatingAt = trace?.navigatingAt;
  const phaseLabel = phase === "ready" ? "Mission chargee" : phase === "error" ? "Mission en erreur" : "Preparation en cours";
  return [
    "EURESIA - Diagnostic de lancement V2",
    "Etat : " + phaseLabel,
    "Parcours : " + (trace?.resumed === true ? "session reprise" : trace?.resumed === false ? "nouvelle session" : "indetermine"),
    "Clic -> ecran de mission (" + phaseLabel.toLowerCase() + ") : " + ms(clickedAt === undefined ? undefined : shownAt - clickedAt),
    stage("express"),
    stage("next"),
    "Type de navigation : " + (isSpa ? "Next.js client (sans rechargement)" : "document complet"),
    "Navigation vers la mission -> ecran actuel : " + ms(navigatingAt === undefined ? undefined : shownAt - navigatingAt),
    "Document mission - TTFB : " + ms(navigation ? navigation.responseStart - navigation.startTime : undefined),
    "Document mission - reception complete : " + ms(navigation ? navigation.responseEnd - navigation.startTime : undefined),
    stage("start"),
    stage("questions"),
    stage("combined"),
    "Document mission -> ecran actuel (hydratation et API incluses) : "
      + ms(isSpa ? undefined : shownAt - performance.timeOrigin),
    clickedAt === undefined
      ? "Note : entree directe ou redirection, clic initial non chronometre. Les durees disponibles restent valides."
      : "Note : le temps total inclut la navigation. Le clic humain de decouverte vers la question suivante est exclu.",
    "Aucun identifiant joueur/session, aucune reponse et aucun secret inclus.",
  ].join("\n");
}

/** Visible during loading, error and ready states on the isolated preview. */
export function MissionLaunchDiagnosticsV1({ phase = "ready" }: { phase?: DiagnosticPhase }) {
  const [report, setReport] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  useEffect(() => {
    if (!missionLaunchDiagnosticsEnabledV1()) return;
    const frame = window.requestAnimationFrame(() => {
      const value = buildReport(readTrace(), Date.now(), phase);
      // Freeze the ready snapshot at the first rendered frame. Previously copying
      // 27s later changed a real 4.6s result into a fake 32s latency.
      if (phase === "ready") {
        try { window.sessionStorage.removeItem(KEY); } catch { /* ignored */ }
        console.info("[mission-launch-perf]", value);
      }
      setReport(value);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [phase]);

  if (!report) return null;
  return (
    <aside data-testid="mission-launch-diagnostics-v1"
      className="rounded-card border border-card-border bg-card p-3 text-xs">
      <p className="font-semibold">Diagnostic de lancement — {phase === "ready" ? "termine" : "en cours"}</p>
      <p className="mt-1 text-muted-foreground">Tu peux copier les mesures, meme si la mission est bloquee.</p>
      <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words text-muted-foreground">{report}</pre>
      <button type="button"
        className="mt-2 min-h-10 rounded-control border border-card-border px-3 font-semibold"
        onClick={() => {
          // Completed missions copy the frozen first-ready snapshot, never the
          // elapsed time since navigating. Live partial reports may refresh.
          const latest = phase === "ready" ? report : buildReport(readTrace(), Date.now(), phase);
          setReport(latest);
          setCopied(false);
          setCopyFailed(false);
          void navigator.clipboard?.writeText(latest)
            .then(() => setCopied(true))
            .catch(() => setCopyFailed(true));
          if (!navigator.clipboard?.writeText) setCopyFailed(true);
        }}>
        {copied ? "Diagnostic copie" : "Copier le diagnostic"}
      </button>
      {copyFailed && <p role="alert" className="mt-2">Copie automatique indisponible : selectionne le texte du diagnostic ci-dessus.</p>}
    </aside>
  );
}
