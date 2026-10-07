import { validMissionStepOrderV1 } from "@/lib/learning/mission-journey-v1";
import type { SupabaseClient } from "@supabase/supabase-js";

export type ResumeRunV1 = {
  id: string; user_id: string; mission_id: string; status: string;
  started_at: string; learning_session_id: string | null; session_slot_id: string | null;
  completed_at?: string | null;
};
export type ResumeStepV1 = { id: string; position: number; role: string; interaction_id: string | null };
export type ResumeAttemptV1 = {
  id: string; user_id: string; mission_run_id: string | null; mission_step_id: string | null;
  interaction_id: string; is_correct: boolean | null; created_at: string;
};
export const resumeRunColumnsV1 = "id,user_id,mission_id,status,started_at,learning_session_id,session_slot_id,completed_at";
export const resumeAttemptColumnsV1 = "id,user_id,mission_run_id,mission_step_id,interaction_id,is_correct,created_at";

/** Only this run's latest scored answers, in the Mission's contiguous canonical order. */
export function canonicalMissionRunV1(runs: readonly ResumeRunV1[], steps: readonly ResumeStepV1[], attempts: readonly ResumeAttemptV1[], userId: string, missionId: string, includeCompleted = false) {
  const ordered = [...steps].sort((a, b) => a.position - b.position);
  const interactive = ordered.filter(step => step.role !== "discovery");
  const validOrder = validMissionStepOrderV1(ordered)
    && new Set(ordered.map(step => step.id)).size === ordered.length;
  const ranked = runs.filter(run => run.user_id === userId && run.mission_id === missionId
    && (run.status === "in_progress" || includeCompleted && run.status === "completed")).map(run => {
    const latest = new Map<string, ResumeAttemptV1>();
    for (const attempt of attempts) {
      if (attempt.user_id !== userId || attempt.mission_run_id !== run.id || !attempt.mission_step_id) continue;
      const previous = latest.get(attempt.mission_step_id);
      if (!previous || attempt.created_at > previous.created_at || attempt.created_at === previous.created_at && attempt.id > previous.id) latest.set(attempt.mission_step_id, attempt);
    }
    const answeredStepIds: string[] = [];
    const answers: Array<{ missionStepId: string; isCorrect: boolean }> = [];
    if (validOrder) for (const step of interactive) {
      const answer = latest.get(step.id);
      if (!step.interaction_id || !answer || typeof answer.is_correct !== "boolean" || answer.interaction_id !== step.interaction_id) break;
      { answeredStepIds.push(step.id); answers.push({ missionStepId: step.id, isCorrect: answer.is_correct }); }
    }
    const validCompleted = run.status === "completed" && Boolean(run.completed_at)
      && interactive.length > 0 && answeredStepIds.length === interactive.length;
    return { run, answeredStepIds, answers, progress: answeredStepIds.length, validCompleted };
  }).filter(result => result.run.status !== "completed" || result.validCompleted);
  ranked.sort((a, b) => Number(b.validCompleted) - Number(a.validCompleted) || b.progress - a.progress
    || b.run.started_at.localeCompare(a.run.started_at) || b.run.id.localeCompare(a.run.id));
  return { selected: ranked[0] ?? null, ranked };
}

/** Paginate all candidates: a database response cap must never hide an older run. */
export async function missionResumeCandidatesV1(client: SupabaseClient, userId: string, missionId: string, context: { sessionId?: string | null; slotId?: string | null }) {
  const runs: ResumeRunV1[] = [];
  for (let offset = 0; ; offset += 1000) {
    let query = client.from("mission_runs").select(resumeRunColumnsV1)
      .eq("user_id", userId).eq("mission_id", missionId).eq("status", "in_progress");
    query = context.slotId ? query.eq("session_slot_id", context.slotId).eq("learning_session_id", context.sessionId)
      : context.sessionId ? query.eq("learning_session_id", context.sessionId) : query.is("learning_session_id", null).is("session_slot_id", null);
    const { data, error } = await query.order("started_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + 999);
    if (error || !data) throw error ?? new Error("Unable to load Mission runs");
    runs.push(...data);
    if (data.length < 1000) return runs;
  }
}

export async function missionResumeAnswersV1(client: SupabaseClient, runs: readonly ResumeRunV1[], userId: string) {
  const attempts: ResumeAttemptV1[] = [];
  // Batch IDs to keep request URLs bounded, paginate legacy multiple-attempt histories.
  for (let batch = 0; batch < runs.length; batch += 100) {
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await client.from("attempts").select(resumeAttemptColumnsV1)
        .eq("user_id", userId).in("mission_run_id", runs.slice(batch, batch + 100).map(run => run.id))
        .order("id").range(offset, offset + 999);
      if (error || !data) throw error ?? new Error("Unable to load Mission answers");
      attempts.push(...data);
      if (data.length < 1000) break;
    }
  }
  return attempts;
}
