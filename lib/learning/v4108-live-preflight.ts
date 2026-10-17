/**
 * V4.10.8.1 - pure, fail-closed dry-run of authenticated mission context.
 * Run and attempts MUST come from authenticated SERVER reads; no database writes.
 * Candidate presentation IDs are not exposed because nothing is persisted.
 */
import {
  V4108GateError, prepareAuthenticatedPresentationV4108,
  type TrustedQuestionV4108,
} from "./v4108-authenticated-shadow-gate.ts";
import { publicQuestionProofV4107 } from "./v4107-public-proof.ts";

export type V4108LiveRun = Readonly<{
  id: string; user_id: string; mission_id: string;
  status: string; content_release_id: string | null;
}>;
export type V4108LiveStep = Readonly<{
  id: string; mission_id: string; interaction_id: string | null;
  role: string | null;
}>;
export type V4108LiveAttempt = Readonly<{ mission_step_id: string | null }>;

export function prepareLiveReadOnlyPreflightV4108(input: Readonly<{
  verifiedUserId: string;
  memberRole: "owner" | "admin" | null;
  serverFlag: string | undefined;
  vercelEnvironment: string | undefined;
  nodeEnvironment: string | undefined;
  versionedContentEnabled: boolean;
  run: V4108LiveRun;
  orderedSteps: readonly V4108LiveStep[];
  recordedAttempts: readonly V4108LiveAttempt[];
  selectedQuestion: TrustedQuestionV4108;
  requestedStepId?: string;
  requestedInteractionId?: string;
}>) {
  const invalid = (): never => { throw new V4108GateError("INVALID_CONTEXT"); };
  const {run} = input;
  if (run.user_id !== input.verifiedUserId || run.status !== "in_progress" ||
      !run.content_release_id || !run.mission_id) {
    throw new V4108GateError("INVALID_CONTEXT");
  }
  const answerSteps = input.orderedSteps.filter(s => s.interaction_id !== null && s.role !== "discovery");
  const expected = answerSteps.map(s => s.id);
  if (!expected.length || expected.length > 100 || new Set(expected).size !== expected.length ||
      answerSteps.some(s => s.mission_id !== run.mission_id)) invalid();
  const answered = new Set<string>();
  for (const attempt of input.recordedAttempts) {
    if (!attempt.mission_step_id || !expected.includes(attempt.mission_step_id)) {
      throw new V4108GateError("INVALID_CONTEXT");
    }
    answered.add(attempt.mission_step_id);
  }
  const answeredStepCount = answered.size;
  for (let i=0; i<expected.length; i++) {
    if (answered.has(expected[i]) !== (i < answeredStepCount)) invalid();
  }
  if (answeredStepCount >= expected.length) invalid();
  const current = answerSteps[answeredStepCount];
  if (input.requestedStepId !== undefined && current.id !== input.requestedStepId) invalid();
  if (input.requestedInteractionId !== undefined &&
      current.interaction_id !== input.requestedInteractionId) invalid();
  if (current.id !== input.selectedQuestion.stepId ||
      current.interaction_id !== input.selectedQuestion.interactionId ||
      input.selectedQuestion.releaseId !== run.content_release_id) invalid();

  const draft = prepareAuthenticatedPresentationV4108({
    actor: {
      userId: input.verifiedUserId, authenticated: true,
      authority: "server-verified-supabase-auth",
    },
    environment: {
      serverFlag: input.serverFlag, vercelEnvironment: input.vercelEnvironment,
      nodeEnvironment: input.nodeEnvironment, serverResolvedRole: input.memberRole,
      versionedContentEnabled: input.versionedContentEnabled,
    },
    requestBody: {runId: run.id, stepId: current.id, optIn: true},
    run: {
      runId: run.id, ownerId: run.user_id, status: "in_progress",
      releaseId: run.content_release_id, expectedStepIds: expected, answeredStepCount,
    },
    step: input.selectedQuestion,
    existingPresentation: null,
    proofFactory: publicQuestionProofV4107,
  });

  // Deliberately exclude draft.presentationId and draft.ownerId: no durable receipt.
  return {
    version: draft.contract,
    status: "eligible_for_local_capture_design" as const,
    missionStepId: current.id,
    publicContentDigest: draft.publicContentDigest,
    proofVersion: "v4107-utf8-length-v1" as const,
    presentationPersisted: false as const,
    canSubmitShadowAnswer: false as const,
    browserDisplayAttested: false as const,
    historicalDeltaAttested: false as const,
    scoringEnabled: false as const,
    databaseWritePerformed: false as const,
  };
}
