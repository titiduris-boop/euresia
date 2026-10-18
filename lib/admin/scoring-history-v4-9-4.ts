/**
 * Eurésia V4.9.4 — integrity-only inspection of EXISTING V0.1 post-event history.
 * No database, no private answers, no synthetic historical deltas.
 * A row linked to a mission is an after-event historical record, NOT an
 * attested before/after pair, even if the previous historical row is known.
 */

export type MissionForHistoryV494 = Readonly<{
  id: string;
  userId: string;
  missionId: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  correctAnswers: number;
  totalAnswers: number;
  contentReleaseId: string;
}>;

export type HistoricalRatingRowV494 = Readonly<{
  id: string;
  userId: string;
  ratingScope: "global" | "domain";
  domainId: string | null;
  rating: number;
  confidence: number;
  evidenceCount: number;
  estimateStatus: string;
  modelVersion: string;
  sourceMissionRunId: string | null;
  sourceDiagnosticRunId: string | null;
  createdAt: string;
}>;

export type AfterRatingV494 = Readonly<{
  domainId: string | null;
  rating: number;
  confidenceIndex: number;
  evidenceCount: number;
  estimateStatus: string;
  capturedAt: string;
}>;

export type HistoricalInspectionV494 = Readonly<{
  missionRunId: string;
  status: "post_recorded" | "post_incomplete" | "missing" | "integrity_error";
  modelVersion: string | null;
  globalAfter: AfterRatingV494 | null;
  domainsAfter: readonly AfterRatingV494[];
  postRecords: number;
  warnings: readonly string[];
  /** THESE ARE ALWAYS UNKNOWN FOR OLD MISSIONS. Never generate a numeric delta. */
  before: null;
  historicalDelta: null;
  historicallyComparable: false;
  provenance: "post_event_rows_only";
}>;

const validDate = (value: string | null): number | null => {
  if (!value) return null;
  const n = Date.parse(value);
  return Number.isFinite(n) ? n : null;
};

function invalidRun(run: MissionForHistoryV494): boolean {
  const started = validDate(run.startedAt);
  const completed = validDate(run.completedAt);
  return run.status !== "completed" || !run.id || !run.userId || !run.missionId
    || started === null || completed === null || completed < started
    || !Number.isInteger(run.correctAnswers) || !Number.isInteger(run.totalAnswers)
    || run.totalAnswers < 0 || run.correctAnswers < 0 || run.correctAnswers > run.totalAnswers;
}

function validHistoricalRow(row: HistoricalRatingRowV494, run: MissionForHistoryV494): boolean {
  const created = validDate(row.createdAt);
  const completed = validDate(run.completedAt);
  return row.sourceMissionRunId === run.id && row.sourceDiagnosticRunId === null
    && row.userId === run.userId && created !== null && completed !== null && created >= completed
    && row.modelVersion === "v0.1"
    && Number.isFinite(row.rating) && row.rating >= 0 && row.rating <= 1000
    && Number.isFinite(row.confidence) && row.confidence >= 0 && row.confidence <= 1
    && Number.isInteger(row.evidenceCount) && row.evidenceCount >= 0
    && ["initial_estimate", "established"].includes(row.estimateStatus)
    && (row.ratingScope === "global" ? row.domainId === null
      : row.ratingScope === "domain" && typeof row.domainId === "string" && row.domainId.length > 0);
}

function asAfter(row: HistoricalRatingRowV494): AfterRatingV494 {
  return {
    domainId: row.domainId,
    rating: row.rating,
    confidenceIndex: row.confidence,
    evidenceCount: row.evidenceCount,
    estimateStatus: row.estimateStatus,
    capturedAt: row.createdAt,
  };
}

/** Validate a scoped source; never silently reassign a row to another player. */
export function inspectHistoricalMissionV494(
  run: MissionForHistoryV494,
  rows: readonly HistoricalRatingRowV494[],
): HistoricalInspectionV494 {
  const warnings: string[] = [];
  const base = {
    missionRunId: run.id,
    before: null,
    historicalDelta: null,
    historicallyComparable: false as const,
    provenance: "post_event_rows_only" as const,
  };
  if (invalidRun(run)) {
    return { ...base, status: "integrity_error", modelVersion: null, globalAfter: null,
      domainsAfter: [], postRecords: 0, warnings: ["Mission invalide ou non terminée."] };
  }
  // The caller must pass ONLY rows linked to this mission. A foreign row is
  // a contract violation, not an excuse to display another player's score.
  if (rows.some(row => !validHistoricalRow(row, run))) {
    return { ...base, status: "integrity_error", modelVersion: null, globalAfter: null,
      domainsAfter: [], postRecords: rows.length, warnings: ["Source, chronologie, propriétaire ou valeurs incohérentes."] };
  }
  if (!rows.length) {
    return { ...base, status: "missing", modelVersion: null, globalAfter: null,
      domainsAfter: [], postRecords: 0, warnings: ["Aucun état historique post-mission enregistré."] };
  }
  const versions = new Set(rows.map(row => row.modelVersion));
  const seen = new Set<string>();
  let duplicated = false;
  for (const row of rows) {
    const key = row.ratingScope === "global" ? "global" : `domain:${row.domainId}`;
    if (seen.has(key)) duplicated = true;
    seen.add(key);
  }
  if (versions.size !== 1 || duplicated) {
    return { ...base, status: "integrity_error", modelVersion: null, globalAfter: null,
      domainsAfter: [], postRecords: rows.length,
      warnings: ["Plusieurs versions de calcul ou enregistrements concurrents pour un même périmètre."] };
  }
  const global = rows.find(row => row.ratingScope === "global") ?? null;
  const domains = rows.filter(row => row.ratingScope === "domain")
    .sort((a, b) => (a.domainId ?? "").localeCompare(b.domainId ?? ""));
  if (!global) warnings.push("État global post-mission absent.");
  if (!domains.length) warnings.push("Aucun état de domaine post-mission.");
  warnings.push("L’état juste avant cette mission n’a pas été attesté ; aucun delta historique n’est calculable.");
  return {
    ...base,
    status: global && domains.length ? "post_recorded" : "post_incomplete",
    modelVersion: [...versions][0],
    globalAfter: global ? asAfter(global) : null,
    domainsAfter: domains.map(asAfter),
    postRecords: rows.length,
    warnings,
  };
}

/** Display a count without treating an observed domain as global coverage. */
export function summarizeHistoricalInspectionsV494(items: readonly HistoricalInspectionV494[]) {
  return {
    inspected: items.length,
    postRecorded: items.filter(item => item.status === "post_recorded").length,
    postIncomplete: items.filter(item => item.status === "post_incomplete").length,
    missing: items.filter(item => item.status === "missing").length,
    integrityErrors: items.filter(item => item.status === "integrity_error").length,
    verifiedBeforeAfter: 0 as const,
  };
}
