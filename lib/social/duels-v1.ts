import "server-only";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { createAdminClient } from "@/lib/supabase/admin";
import { validateAnswer } from "@/lib/learning/answer-validation-v1";

export const QUESTION_COUNT = 10;
export { QUESTION_TIME_LIMIT_SECONDS } from "@/lib/social/duel-timing-v1";
function timestamp(value: unknown): string { const text = string(value); if (!Number.isFinite(Date.parse(text))) throw failure(); return text; }
export type DuelStatusV1 = "pending" | "active" | "completed" | "declined" | "cancelled";
type JsonObject = Record<string, unknown>;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const username = /^[A-Za-z0-9_]{3,20}$/;
const failure = () => new Error("Action Duel indisponible ou non autorisée.");
function object(value: unknown): JsonObject {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw failure();
  return value as JsonObject;
}
function string(value: unknown): string { if (typeof value !== "string") throw failure(); return value; }
function id(value: unknown): string { const text = string(value); if (!uuid.test(text)) throw failure(); return text; }
function name(value: unknown): string { const text = string(value); if (!username.test(text)) throw failure(); return text; }
function integer(value: unknown, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) throw failure();
  return value;
}
function status(value: unknown): DuelStatusV1 {
  if (!["pending", "active", "completed", "declined", "cancelled"].includes(string(value))) throw failure();
  return value as DuelStatusV1;
}
function interactionType(value: unknown): "qcm" | "true_false" | "short_answer" {
  if (!["qcm", "true_false", "short_answer"].includes(string(value))) throw failure();
  return value as "qcm" | "true_false" | "short_answer";
}
/** Explicit nested allowlist, including options; arbitrary private JSON never escapes. */
function publicPayload(value: unknown, type: string) {
  const row = object(value);
  if (type !== "qcm") return {};
  if (!Array.isArray(row.options)) throw failure();
  return { options: row.options.map(item => {
    const option = object(item);
    return { id: string(option.id), label: string(option.label) };
  }) };
}
async function actor() {
  try {
    const { data: { user }, error } = await getRequestUserV1();
    if (error || !user) throw failure();
    return user.id;
  } catch { throw failure(); }
}
async function rpc(actorId: string, fn: string, parameters: JsonObject = {}): Promise<unknown> {
  try {
    const { data, error } = await createAdminClient().rpc(fn, { ...parameters, p_actor_id: actorId });
    if (error) throw failure();
    return data;
  } catch { throw failure(); }
}
export async function createDuelV1(targetUsername: string) {
  if (typeof targetUsername !== "string" || !username.test(targetUsername.trim())) throw failure();
  const row = object(await rpc(await actor(), "create_duel_v1", { p_username: targetUsername.trim() }));
  if (row.status !== "pending") throw failure();
  return { duelId: id(row.duelId), status: "pending" as const };
}
async function respond(action: "accept" | "decline" | "cancel", duelId: string) {
  id(duelId);
  return status(await rpc(await actor(), `${action}_duel_v1`, { p_duel_id: duelId }));
}
export const acceptDuelV1 = (duelId: string) => respond("accept", duelId);
export const declineDuelV1 = (duelId: string) => respond("decline", duelId);
export const cancelDuelV1 = (duelId: string) => respond("cancel", duelId);
export async function getDuelsOverviewV1() {
  const data = object(await rpc(await actor(), "get_duels_overview_v1"));
  function items(value: unknown) {
    if (!Array.isArray(value)) throw failure();
    return value.map(item => {
      const row = object(item);
      return { duelId: id(row.duelId), opponentUsername: name(row.opponentUsername), status: status(row.status), answeredCount: integer(row.answeredCount, 0, 10), myScore: row.status !== "completed" || row.myScore == null ? null : integer(row.myScore, 0, 10), theirScore: row.status !== "completed" || row.theirScore == null ? null : integer(row.theirScore, 0, 10) };
    });
  }
  return { received: items(data.received), toPlay: items(data.toPlay), waiting: items(data.waiting), completed: items(data.completed) };
}
export async function getDuelPlayStateV1(duelId: string) {
  id(duelId);
  const row = object(await rpc(await actor(), "get_duel_play_state_v1", { p_duel_id: duelId }));
  const duelStatus = status(row.status);
  const answeredCount = integer(row.answeredCount, 0, QUESTION_COUNT);
  const nextPosition = duelStatus === "active" && answeredCount < QUESTION_COUNT ? answeredCount + 1 : null;
  let question = null;
  if (nextPosition !== null) {
    const q = object(row.question);
    const type = interactionType(q.interactionType);
    if (integer(q.position, 1, QUESTION_COUNT) !== nextPosition || row.nextPosition !== nextPosition) throw failure();
    question = { questionId: id(q.questionId), position: nextPosition, interactionType: type, prompt: string(q.prompt), publicPayload: publicPayload(q.publicPayload, type), expiresAt: timestamp(q.expiresAt), timeLimitSeconds: q.timeLimitSeconds == null ? 10 : integer(q.timeLimitSeconds, 10, 20) };
  }
  return { duelId: id(row.duelId), opponentUsername: name(row.opponentUsername), status: duelStatus, answeredCount, nextPosition, question, serverNow: timestamp(row.serverNow) };
}
/** No actor, verdict or solution is accepted from the caller. A retry returns only acknowledgement. */
export async function submitDuelAnswerV1(duelId: string, questionId: string, answerPayload: JsonObject, responseTimeMs: number | null = null) {
  id(duelId); id(questionId); object(answerPayload);
  if (responseTimeMs !== null) integer(responseTimeMs, 0, 2147483647);
  // Copy before any await: caller mutations cannot change the graded payload.
  let answer: JsonObject;
  try { answer = object(JSON.parse(JSON.stringify(answerPayload))); }
  catch { throw failure(); }
  const actorId = await actor();
  const context = object(await rpc(actorId, "get_duel_answer_context_v1", { p_duel_id: duelId, p_duel_question_id: questionId }));
  const type = interactionType(context.interactionType);
  if ((type === "qcm" && (typeof answer.selected_option !== "string" || !answer.selected_option.trim())) ||
      (type === "true_false" && typeof answer.value !== "boolean") ||
      (type === "short_answer" && typeof answer.value !== "string")) throw failure();
  answer = type === "qcm" ? { selected_option: answer.selected_option } : { value: answer.value };
  const isCorrect = validateAnswer(type, answer, object(context.solution));
  const row = object(await rpc(actorId, "submit_duel_answer_v1", { p_duel_id: duelId, p_duel_question_id: questionId, p_answer_payload: answer, p_response_time_ms: responseTimeMs, p_is_correct: isCorrect }));
  if (row.recorded !== true) throw failure();
  return { recorded: true as const };
}
export async function getDuelResultV1(duelId: string) {
  id(duelId);
  const row = object(await rpc(await actor(), "get_duel_result_v1", { p_duel_id: duelId }));
  const a = integer(row.challengerScore, 0, QUESTION_COUNT), b = integer(row.opponentScore, 0, QUESTION_COUNT);
  if (!Array.isArray(row.questions) || row.questions.length !== QUESTION_COUNT) throw failure();
  return { duelId: id(row.duelId), challengerUsername: name(row.challengerUsername), opponentUsername: name(row.opponentUsername), challengerScore: a, opponentScore: b, myRole: row.myRole === "challenger" ? "challenger" as const : row.myRole === "opponent" ? "opponent" as const : (() => { throw failure(); })(),
    winner: a > b ? "challenger" as const : b > a ? "opponent" as const : "draw" as const,
    questions: row.questions.map((item, index) => {
      const q = object(item), type = interactionType(q.interactionType), solution = object(q.correctAnswer);
      if (integer(q.position, 1, QUESTION_COUNT) !== index + 1) throw failure();
      let correctAnswer: JsonObject;
      if (type === "qcm") correctAnswer = { correct_option_id: string(solution.correct_option_id) };
      else if (type === "true_false") {
        if (typeof solution.value !== "boolean") throw failure();
        correctAnswer = { value: solution.value };
      } else {
        if (!Array.isArray(solution.accepted_answers)) throw failure();
        correctAnswer = { accepted_answers: solution.accepted_answers.map(string) };
      }
      const own = object(q.ownAnswer);
      const ownAnswer = own.timeout === true ? { timeout: true } : type === "qcm" ? { selected_option: string(own.selected_option) } : type === "true_false" ? { value: own.value === true } : { value: string(own.value) };
      return { ownAnswer, position: index + 1, prompt: string(q.prompt), interactionType: type, publicPayload: publicPayload(q.publicPayload, type), correctAnswer, explanation: q.explanation === null ? null : string(q.explanation) };
    }) };
}

export type DuelPlayStateV1 = Awaited<ReturnType<typeof getDuelPlayStateV1>>;
export type DuelsOverviewV1 = Awaited<ReturnType<typeof getDuelsOverviewV1>>;
