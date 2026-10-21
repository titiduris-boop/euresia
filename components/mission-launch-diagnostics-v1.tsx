"use client";

import { useEffect, useState } from "react";

/**
 * Opt-in launch diagnostic: anonymous durations only.
 * Never stores personal identifiers, session/run IDs, URLs, answers or tokens.
 */
const KEY = "euresia-mission-launch-diagnostics-v1";
type Stage = "express" | "next" | "start" | "questions";
type StageTiming = { clientMs: number; serverTiming: string | null };
type LaunchTrace = {
  clickedAt: number;
  resumed?: boolean;
  navigatingAt?: number;
  stages: Partial<Record<Stage, StageTiming>>;
};

function isEnabled() {
  return typeof window !== "undefined"
    && new URLSearchParams(window.location.search).get("perf") === "1";
}

function readTrace(): LaunchTrace | null {
  if (!isEnabled()) return null;
  try {
    const raw: unknown = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null");
    if (!raw || typeof raw !== "object") return null;
    const value = raw as LaunchTrace;
    if (!Number.isFinite(value.clickedAt) || !value.stages
      || Date.now() - value.clickedAt > 120_000 || Date.now() < value.clickedAt) return null;
    return value;
  } catch {
    return null;
  }
}

function writeTrace(trace: LaunchTrace) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(trace));
  } catch {
    // Disabling sessionStorage cannot prevent the game from starting.
  }
}

export function beginMissionLaunchMeasurementV1() {
  if (isEnabled()) writeTrace({ clickedAt: Date.now(), stages: {} });
}

export function recordMissionLaunchStageV1(stage: Stage, clientMs: number, serverTiming: string | null) {
  const trace = readTrace();
  if (!trace) return;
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

export function forwardMissionLaunchDiagnosticV1(url: string): string {
  if (!isEnabled()) return url;
  const trace = readTrace();
  if (trace) {
    trace.navigatingAt = Date.now();
    writeTrace(trace);
  }
  return url + (url.includes("?") ? "&" : "?") + "perf=1";
}

const ms = (value: number | undefined) =>
  typeof value === "number" && Number.isFinite(value) ? Math.round(value) + " ms" : "non mesuré";

function buildReport(trace: LaunchTrace, shownAt: number): string {
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  const stage = (name: Stage) => {
    const item = trace.stages[name];
    if (!item) return name + " : non applicable / absent";
    return name + " : " + ms(item.clientMs)
      + (item.serverTiming ? " (serveur : " + item.serverTiming + ")" : "");
  };
  return [
    "EURÉSIA - Diagnostic de lancement V1",
    "Parcours : " + (trace.resumed === true ? "session reprise" : trace.resumed === false ? "nouvelle session" : "indéterminé"),
    "Clic -> premier écran de mission prêt : " + ms(shownAt - trace.clickedAt),
    stage("express"),
    stage("next"),
    "Navigation native -> écran prêt : " + ms(trace.navigatingAt ? shownAt - trace.navigatingAt : undefined),
    "Document mission - TTFB : " + ms(navigation ? navigation.responseStart - navigation.startTime : undefined),
    "Document mission - réception complète : " + ms(navigation ? navigation.responseEnd - navigation.startTime : undefined),
    stage("start"),
    stage("questions"),
    "Document mission -> premier écran prêt (hydratation + APIs incluses) : " + ms(shownAt - performance.timeOrigin),
    "Mesure arrêtée à l'affichage de la fiche découverte, AVANT le clic humain sur la question suivante.",
    "Aucun identifiant joueur/session, aucune réponse et aucun secret inclus.",
  ].join("\n");
}

/** Mount only when immutable questions have loaded and the mission UI is playable. */
export function MissionLaunchDiagnosticsV1() {
  const [report, setReport] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isEnabled()) return;
    const frame = window.requestAnimationFrame(() => {
      const trace = readTrace();
      if (!trace) return;
      const value = buildReport(trace, Date.now());
      try { window.sessionStorage.removeItem(KEY); } catch { /* ignored */ }
      setReport(value);
      console.info("[mission-launch-perf]", value);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  if (!report) return null;
  return (
    <aside data-testid="mission-launch-diagnostics-v1" className="rounded-card border border-card-border bg-card p-3 text-xs">
      <p className="font-semibold">Diagnostic de lancement (mode perf)</p>
      <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words text-muted-foreground">{report}</pre>
      <button type="button" className="mt-2 min-h-10 rounded-control border border-card-border px-3 font-semibold"
        onClick={() => {
          void navigator.clipboard.writeText(report).then(() => setCopied(true)).catch(() => setCopied(false));
        }}>{copied ? "Diagnostic copié" : "Copier le diagnostic"}</button>
    </aside>
  );
}
