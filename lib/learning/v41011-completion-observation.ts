/**
 * V4.10.11 — pure, fail-closed read-only completion observation.
 * Derived ONLY from authenticated server reads. Not a V4 scoring event,
 * browser display proof, or evidence of atomic PostgreSQL capture.
 */
import { V4108GateError } from "./v4108-authenticated-shadow-gate.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const uuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
const unavailable = (): never => { throw new V4108GateError("PREVIEW_UNAVAILABLE"); };
const badContext = (): never => { throw new V4108GateError("INVALID_CONTEXT"); };

export type CompletionObservationRunV41011 = Readonly<{
  id: string; user_id: string; mission_id: string; status: string;
  content_release_id: string | null;
}>;
export type CompletionObservationStepV41011 = Readonly<{
  id: string; mission_id: string; interaction_id: string | null; role: string | null;
}>;
export type CompletionObservationAttemptV41011 = Readonly<{
  mission_step_id: string | null;
}>;

export function observeAuthenticatedCompletionV41011(input: Readonly<{
  verifiedUserId: string;
  memberRole: "owner" | "admin" | null;
  serverFlag: string | undefined;
  vercelEnvironment: string | undefined;
  nodeEnvironment: string | undefined;
  versionedContentEnabled: boolean;
  run: CompletionObservationRunV41011;
  orderedSteps: readonly CompletionObservationStepV41011[];
  recordedAttempts: readonly CompletionObservationAttemptV41011[];
}>) {
  const inAllowedEnvironment = input.vercelEnvironment === "preview" ||
    input.vercelEnvironment === "development" ||
    (input.vercelEnvironment === undefined && input.nodeEnvironment === "development");
  if (!inAllowedEnvironment || input.serverFlag !== "1" ||
      !input.versionedContentEnabled ||
      (input.memberRole !== "owner" && input.memberRole !== "admin") ||
      !uuid(input.verifiedUserId)) unavailable();

  const run = input.run;
  if (!uuid(run.id) || !uuid(run.mission_id) || !uuid(run.user_id) ||
      run.user_id !== input.verifiedUserId || run.status !== "in_progress" ||
      !run.content_release_id || typeof run.content_release_id !== "string" ||
      run.content_release_id.length > 120) badContext();
  if (!Array.isArray(input.orderedSteps) || input.orderedSteps.length > 150 ||
      !Array.isArray(input.recordedAttempts) || input.recordedAttempts.length > 1000) badContext();

  const answerSteps = input.orderedSteps.filter(s => s.interaction_id !== null && s.role !== "discovery");
  if (!answerSteps.length || answerSteps.length > 100 ||
      input.orderedSteps.some(s => !uuid(s.id) || s.mission_id !== run.mission_id ||
        (s.interaction_id !== null && !uuid(s.interaction_id))) ||
      new Set(input.orderedSteps.map(s => s.id)).size !== input.orderedSteps.length) badContext();

  const ids = answerSteps.map(s => s.id);
  const known = new Set(ids);
  const answered = new Set<string>();
  for (const attempt of input.recordedAttempts) {
    if (!uuid(attempt.mission_step_id) || !known.has(attempt.mission_step_id)) {
      throw new V4108GateError("INVALID_CONTEXT");
    }
    answered.add(attempt.mission_step_id);
  }
  const answeredCount = answered.size;
  // No invented timeline: refuse non-prefix history rather than counting it as a valid mission.
  for (let i=0;i<ids.length;i++) {
    if (answered.has(ids[i]) !== (i < answeredCount)) badContext();
  }

  const evidenceState = answeredCount === ids.length ? "source_answers_observed" :
    answeredCount === 0 ? "no_answers_recorded" : "partial_source_answers";
  return {
    version: "v41011-authenticated-completion-observation-v1" as const,
    status: evidenceState,
    expectedInteractionCount: ids.length,
    distinctAnsweredInteractions: answeredCount,
    attemptRecordsObserved: input.recordedAttempts.length,
    duplicateAttemptRecords: input.recordedAttempts.length - answeredCount,
    observedPrefixConsistent: true as const,
    officialCompletionPerformed: false as const,
    shadowCompletionAuthorized: false as const,
    shadowTransactionProofChecked: false as const,
    browserDisplayAttested: false as const,
    historicalDeltaAttested: false as const,
    scoringEnabled: false as const,
    databaseWritePerformed: false as const,
    sourceIsTransactionalSnapshot: false as const,
  };
}
