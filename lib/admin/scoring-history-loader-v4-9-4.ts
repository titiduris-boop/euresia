import "server-only";

import {requireAdminV1} from "@/lib/admin/admin-access-v1";
import {createAdminClient} from "@/lib/supabase/admin";
import {
  inspectHistoricalMissionV494,
  summarizeHistoricalInspectionsV494,
  type HistoricalRatingRowV494,
  type MissionForHistoryV494,
} from "@/lib/admin/scoring-history-v4-9-4";

const MAX_MISSIONS = 25;
const MAX_HISTORY_ROWS = 1000;

type DbMission = {
  id: string; user_id: string; mission_id: string; status: string;
  started_at: string; completed_at: string | null; correct_answers: number;
  total_answers: number; content_release_id: string;
};
type DbHistory = {
  id: string; user_id: string; rating_scope: "global" | "domain";
  domain_id: string | null; rating: number; confidence: number;
  evidence_count: number; estimate_status: string; model_version: string;
  source_mission_run_id: string | null; source_diagnostic_run_id: string | null;
  created_at: string;
};
type DbMissionTitle = {id: string; title: string};
type DbDomain = {id: string; name: string};

function normalizedMission(value: DbMission): MissionForHistoryV494 {
  return {
    id: value.id,
    userId: value.user_id,
    missionId: value.mission_id,
    status: value.status,
    startedAt: value.started_at,
    completedAt: value.completed_at,
    correctAnswers: Number(value.correct_answers),
    totalAnswers: Number(value.total_answers),
    contentReleaseId: value.content_release_id,
  };
}

function normalizedHistory(value: DbHistory): HistoricalRatingRowV494 {
  return {
    id: value.id,
    userId: value.user_id,
    ratingScope: value.rating_scope,
    domainId: value.domain_id,
    rating: Number(value.rating),
    confidence: Number(value.confidence),
    evidenceCount: Number(value.evidence_count),
    estimateStatus: value.estimate_status,
    modelVersion: value.model_version,
    sourceMissionRunId: value.source_mission_run_id,
    sourceDiagnosticRunId: value.source_diagnostic_run_id,
    createdAt: value.created_at,
  };
}

/**
 * Server-only. Fail-closed admin authorization BEFORE creating privileged client.
 * Fetches no answers, email addresses, XP events or secret values. No writes.
 */
export async function loadAdminHistoryV494() {
  await requireAdminV1();
  const admin = createAdminClient();
  const {data: rawRuns, error: runsError} = await admin
    .from("mission_runs")
    .select("id,user_id,mission_id,status,started_at,completed_at,correct_answers,total_answers,content_release_id")
    .eq("status", "completed")
    .order("completed_at", {ascending: false})
    .order("id", {ascending: false})
    .limit(MAX_MISSIONS);
  if (runsError || !rawRuns) throw new Error("Historique des missions indisponible");
  const runs = (rawRuns as DbMission[]).map(normalizedMission);
  if (!runs.length) return {missions: [], summary: summarizeHistoricalInspectionsV494([]), domainNames: {} as Record<string, string>};

  const runIds = runs.map(run => run.id);
  const missionIds = [...new Set(runs.map(run => run.missionId))];
  const [historyResult, titlesResult, domainsResult] = await Promise.all([
    admin.from("user_rating_history")
      .select("id,user_id,rating_scope,domain_id,rating,confidence,evidence_count,estimate_status,model_version,source_mission_run_id,source_diagnostic_run_id,created_at")
      .in("source_mission_run_id", runIds).order("id", {ascending: true}).limit(MAX_HISTORY_ROWS),
    admin.from("missions").select("id,title").in("id", missionIds),
    admin.from("domains").select("id,name").limit(30),
  ]);
  if (historyResult.error || !historyResult.data || historyResult.data.length === MAX_HISTORY_ROWS ||
    titlesResult.error || !titlesResult.data || domainsResult.error || !domainsResult.data) {
    throw new Error("Lecture de l’historique impossible ou incomplète");
  }
  const titleById = new Map((titlesResult.data as DbMissionTitle[]).map(row => [row.id, row.title]));
  const nameById = new Map((domainsResult.data as DbDomain[]).map(row => [row.id, row.name]));
  const byRun = new Map<string, HistoricalRatingRowV494[]>();
  for (const row of historyResult.data as DbHistory[]) {
    const normalized = normalizedHistory(row);
    if (!normalized.sourceMissionRunId) continue;
    const group = byRun.get(normalized.sourceMissionRunId) ?? [];
    group.push(normalized);
    byRun.set(normalized.sourceMissionRunId, group);
  }
  const missions = runs.map(run => ({
    id: run.id,
    title: titleById.get(run.missionId) ?? "Mission",
    completedAt: run.completedAt,
    correctAnswers: run.correctAnswers,
    totalAnswers: run.totalAnswers,
    contentReleaseId: run.contentReleaseId,
    inspection: inspectHistoricalMissionV494(run, byRun.get(run.id) ?? []),
  }));
  // Return only already-redacted inspection objects. Player identifiers never
  // reach the page component; no client-side Supabase/admin credentials.
  return {missions, summary: summarizeHistoricalInspectionsV494(missions.map(mission => mission.inspection)), domainNames: Object.fromEntries(nameById)};
}
