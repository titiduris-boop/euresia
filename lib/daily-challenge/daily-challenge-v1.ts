import "server-only";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { createAdminClient } from "@/lib/supabase/admin";
import { validateAnswer } from "@/lib/learning/answer-validation-v1";
import { projectDailyChallengeResultV1 } from "@/lib/daily-challenge/daily-challenge-result-model-v1";
import { calculateMissionGameplayV2, summarizeExpressGameplayV2 } from "@/lib/gamification/mission-gameplay-v2";

export { getEuresiaChallengeDateV1 } from "@/lib/daily-challenge/daily-challenge-date-v1";
import { getEuresiaChallengeDateV1 } from "@/lib/daily-challenge/daily-challenge-date-v1";
const fail = () => new Error("Défi du jour indisponible.");
function obj(v: unknown): Record<string, unknown> { if (!v || typeof v !== "object" || Array.isArray(v)) throw fail(); return v as Record<string, unknown>; }
function text(v: unknown): string { if (typeof v !== "string") throw fail(); return v; }
async function invoke(name: string, args: Record<string, unknown> = {}) {
  const { data: { user }, error: authError } = await getRequestUserV1(); if (authError || !user) throw fail();
  const { data, error } = await createAdminClient().rpc(name, { ...args, p_actor_id: user.id }); if (error) throw fail(); return data;
}
export async function getDailyChallengeStateV1() { return obj(await invoke("get_daily_challenge_state_v1", { p_date: getEuresiaChallengeDateV1() })); }
export async function startDailyChallengeV1() { return obj(await invoke("start_daily_challenge_v1", { p_date: getEuresiaChallengeDateV1() })); }
export async function submitDailyChallengeAnswerV1(runId: string, questionId: string, input: Record<string, unknown>) {
  const context = obj(await invoke("get_daily_challenge_answer_context_v1", { p_run_id: runId, p_question_id: questionId }));
  const type = text(context.interactionType); const solution = obj(context.solution); let answer: Record<string, unknown>;
  if (type === "qcm" && typeof input.selected_option === "string") answer = { selected_option: input.selected_option };
  else if (type === "true_false" && typeof input.value === "boolean") answer = { value: input.value };
  else if (type === "short_answer" && typeof input.value === "string") answer = { value: input.value.slice(0, 500) };
  else throw fail();
  const correct = validateAnswer(type, answer, solution);
  const result = obj(await invoke("submit_daily_challenge_answer_v1", { p_run_id: runId, p_question_id: questionId, p_answer: answer, p_is_correct: correct }));
  if (result.recorded !== true) throw fail(); return { recorded: true };
}
export async function getDailyChallengeResultV1(runId: string) { return projectDailyChallengeResultV1(await invoke("get_daily_challenge_result_v1", { p_run_id: runId })); }
export async function getDailyChallengeHistoryV1() {
  const date = getEuresiaChallengeDateV1();
  const before = new Date(`${date}T00:00:00Z`); before.setUTCDate(before.getUTCDate() + 1);
  const data = await invoke("get_daily_challenge_history_v1", { p_before: before.toISOString().slice(0, 10) });
  if (!Array.isArray(data)) throw fail();
  return data.map(item => {
    const row = obj(item); const answers = row.answers;
    if (!Array.isArray(answers) || answers.some(value => typeof value !== "boolean")) throw fail();
    const summary = calculateDailyChallengeV1(answers as boolean[]);
    return { challengeDate: text(row.challengeDate), score: summary.score, medal: summary.medal === "gold" ? "Or" : summary.medal === "silver" ? "Argent" : summary.medal === "bronze" ? "Bronze" : "—" };
  });
}
export function calculateDailyChallengeV1(answers: readonly boolean[]) { return { ...calculateMissionGameplayV2(answers), ...summarizeExpressGameplayV2(answers) }; }
