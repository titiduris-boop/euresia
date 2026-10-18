import { randomUUID } from "node:crypto";

/**
 * V4.10.8: pure preparation for a LOCAL/preview authenticated shadow capture.
 * This file never opens a DB connection or writes production state.
 * Binding to a real API requires a separate audited, explicit server adapter.
 */
export const V4108_CAPTURE_VERSION = "v4108-auth-bound-preview-v1" as const;
export const V4107_PROOF_VERSION = "v4107-utf8-length-v1" as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SHA = /^sha256:[0-9a-f]{64}$/;
const uuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

export class V4108GateError extends Error {
  readonly code: "PREVIEW_UNAVAILABLE" | "INVALID_CONTEXT" | "REPLAY_CONFLICT";
  constructor(code: V4108GateError["code"]) {
    super("V4.10.8 preview unavailable");
    this.code = code;
  }
}
function block(code: V4108GateError["code"]): never {
  throw new V4108GateError(code);
}

type Role = "owner" | "admin" | null;
export type ServerActorV4108 = Readonly<{
  userId: string;
  authenticated: boolean;
  authority: "server-verified-supabase-auth";
}>;
export type PreviewEnvironmentV4108 = Readonly<{
  serverFlag: string | undefined;
  vercelEnvironment: string | undefined;
  nodeEnvironment: string | undefined;
  serverResolvedRole: Role;
  versionedContentEnabled: boolean;
}>;
export type TrustedRunV4108 = Readonly<{
  runId: string;
  ownerId: string;
  status: "in_progress" | "completed" | "cancelled";
  releaseId: string;
  expectedStepIds: readonly string[];
  answeredStepCount: number;
}>;
export type TrustedQuestionV4108 = Readonly<{
  stepId: string;
  interactionId: string;
  releaseId: string;
  publicQuestion: Readonly<{
    id: string;
    interactionType: string;
    prompt: string;
    publicPayload: Record<string, unknown>;
    baseDifficulty: number;
  }>;
}>;
export type ProofV4108 = Readonly<{
  version: "v4107-utf8-length-v1";
  publicContentDigest: string;
  digestAlgorithm: "sha256-utf8-framed-v1";
  browserDisplayAttested: false;
  historicalDeltaAttested: false;
  scoringEnabled: false;
}>;
export type PersistedPresentationV4108 = Readonly<{
  presentationId: string;
  ownerId: string;
  runId: string;
  stepId: string;
  releaseId: string;
  interactionId: string;
  publicContentDigest: string;
}>;
export type PersistedAttemptV4108 = Readonly<{
  attemptId: string;
  presentationId: string;
  ownerId: string;
  runId: string;
  stepId: string;
  payloadDigest: string;
}>;
export type ServerProofFactoryV4108 = (
  input: Readonly<{
    missionRunId: string;
    missionStepId: string;
    releaseId: string;
    question: TrustedQuestionV4108["publicQuestion"];
  }>,
) => ProofV4108;

function validateBody(
  body: unknown,
  allowedKeys: readonly string[],
): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.getPrototypeOf(body) !== Object.prototype) block("INVALID_CONTEXT");
  const payload = body as Record<string, unknown>;
  for (const k of Object.keys(payload)) if (!allowedKeys.includes(k)) block("INVALID_CONTEXT");
  if (payload.optIn !== true || !uuid(payload.runId) || !uuid(payload.stepId)) {
    block("INVALID_CONTEXT");
  }
  return payload;
}
function authorize(
  actor: ServerActorV4108,
  environment: PreviewEnvironmentV4108,
): void {
  const permittedEnvironment = environment.vercelEnvironment === "preview" ||
    environment.vercelEnvironment === "development" ||
    (environment.vercelEnvironment === undefined && environment.nodeEnvironment === "development");
  if (environment.serverFlag !== "1" || !permittedEnvironment ||
      !environment.versionedContentEnabled ||
      (environment.serverResolvedRole !== "owner" && environment.serverResolvedRole !== "admin") ||
      actor.authority !== "server-verified-supabase-auth" || !actor.authenticated || !uuid(actor.userId)) {
    block("PREVIEW_UNAVAILABLE");
  }
}
function verifyRunAndStep(
  actor: ServerActorV4108,
  run: TrustedRunV4108,
  step: TrustedQuestionV4108,
  payload: Record<string, unknown>,
): void {
  if (!uuid(run.runId) || !uuid(run.ownerId) || !uuid(step.stepId) ||
      !uuid(step.interactionId) || !uuid(step.publicQuestion.id) ||
      !run.releaseId || !step.releaseId || run.ownerId !== actor.userId ||
      run.runId !== payload.runId || step.stepId !== payload.stepId ||
      step.releaseId !== run.releaseId || step.publicQuestion.id !== step.interactionId ||
      !Number.isInteger(run.answeredStepCount) || run.answeredStepCount < 0 ||
      run.answeredStepCount > run.expectedStepIds.length ||
      !run.expectedStepIds.every(uuid) ||
      new Set(run.expectedStepIds).size !== run.expectedStepIds.length ||
      !run.expectedStepIds.includes(step.stepId)) block("INVALID_CONTEXT");
}
function calculateTrustedProof(
  run: TrustedRunV4108,
  step: TrustedQuestionV4108,
  proofFactory: ServerProofFactoryV4108,
): ProofV4108 {
  const proof = proofFactory({
    missionRunId: run.runId,
    missionStepId: step.stepId,
    releaseId: step.releaseId,
    question: step.publicQuestion,
  });
  if (proof.version !== V4107_PROOF_VERSION ||
      proof.digestAlgorithm !== "sha256-utf8-framed-v1" ||
      !SHA.test(proof.publicContentDigest) ||
      proof.browserDisplayAttested !== false ||
      proof.historicalDeltaAttested !== false ||
      proof.scoringEnabled !== false) block("INVALID_CONTEXT");
  return proof;
}
function verifyPresentation(
  actor: ServerActorV4108,
  run: TrustedRunV4108,
  step: TrustedQuestionV4108,
  receipt: PersistedPresentationV4108,
  proof: ProofV4108,
): void {
  if (!uuid(receipt.presentationId) || receipt.ownerId !== actor.userId ||
      receipt.runId !== run.runId || receipt.stepId !== step.stepId ||
      receipt.releaseId !== run.releaseId || receipt.interactionId !== step.interactionId ||
      receipt.publicContentDigest !== proof.publicContentDigest) block("REPLAY_CONFLICT");
}

export function prepareAuthenticatedPresentationV4108(input: Readonly<{
  actor: ServerActorV4108;
  environment: PreviewEnvironmentV4108;
  requestBody: unknown;
  run: TrustedRunV4108;
  step: TrustedQuestionV4108;
  existingPresentation: PersistedPresentationV4108 | null;
  proofFactory: ServerProofFactoryV4108;
}>): Readonly<{
  contract: typeof V4108_CAPTURE_VERSION;
  operation: "issue" | "reuse";
  ownerId: string;
  presentationId: string;
  runId: string;
  stepId: string;
  releaseId: string;
  interactionId: string;
  publicContentDigest: string;
  browserDisplayAttested: false;
  scoringEnabled: false;
  databaseWritePerformed: false;
}> {
  authorize(input.actor, input.environment);
  const payload = validateBody(input.requestBody, ["runId", "stepId", "optIn"]);
  verifyRunAndStep(input.actor, input.run, input.step, payload);
  const proof = calculateTrustedProof(input.run, input.step, input.proofFactory);
  if (input.existingPresentation !== null) {
    verifyPresentation(input.actor, input.run, input.step, input.existingPresentation, proof);
    return {
      contract: V4108_CAPTURE_VERSION,
      operation: "reuse",
      ownerId: input.actor.userId,
      presentationId: input.existingPresentation.presentationId,
      runId: input.run.runId,
      stepId: input.step.stepId,
      releaseId: input.run.releaseId,
      interactionId: input.step.interactionId,
      publicContentDigest: proof.publicContentDigest,
      browserDisplayAttested: false,
      scoringEnabled: false,
      databaseWritePerformed: false,
    };
  }
  if (input.run.status !== "in_progress" ||
      input.run.expectedStepIds[input.run.answeredStepCount] !== input.step.stepId) block("INVALID_CONTEXT");
  return {
    contract: V4108_CAPTURE_VERSION,
    operation: "issue",
    ownerId: input.actor.userId,
    presentationId: randomUUID(),
    runId: input.run.runId,
    stepId: input.step.stepId,
    releaseId: input.run.releaseId,
    interactionId: input.step.interactionId,
    publicContentDigest: proof.publicContentDigest,
    browserDisplayAttested: false,
    scoringEnabled: false,
    databaseWritePerformed: false,
  };
}

export function prepareAuthenticatedAnswerV4108(input: Readonly<{
  actor: ServerActorV4108;
  environment: PreviewEnvironmentV4108;
  requestBody: unknown;
  run: TrustedRunV4108;
  step: TrustedQuestionV4108;
  persistedPresentation: PersistedPresentationV4108;
  existingAttempt: PersistedAttemptV4108 | null;
  serverValidatedAnswerDigest: string;
  proofFactory: ServerProofFactoryV4108;
}>): Readonly<{
  contract: typeof V4108_CAPTURE_VERSION;
  operation: "submit" | "reuse";
  attemptId: string;
  presentationId: string;
  runId: string;
  stepId: string;
  ownerId: string;
  serverValidatedAnswerDigest: string;
  expectedPublicProof: string;
  requiredAtomicLabProcedure: "submit_linked_answer_v4106";
  databaseWritePerformed: false;
  browserDisplayAttested: false;
  historicalDeltaAttested: false;
  scoringEnabled: false;
}> {
  authorize(input.actor, input.environment);
  const payload = validateBody(input.requestBody, ["runId", "stepId", "presentationId", "optIn"]);
  if (!uuid(payload.presentationId)) block("INVALID_CONTEXT");
  verifyRunAndStep(input.actor, input.run, input.step, payload);
  const proof = calculateTrustedProof(input.run, input.step, input.proofFactory);
  verifyPresentation(input.actor, input.run, input.step, input.persistedPresentation, proof);
  if (payload.presentationId !== input.persistedPresentation.presentationId ||
      !SHA.test(input.serverValidatedAnswerDigest)) block("INVALID_CONTEXT");
  let operation: "submit" | "reuse" = "submit";
  let attemptId: string = randomUUID();
  if (input.existingAttempt) {
    const existing = input.existingAttempt;
    if (!uuid(existing.attemptId) || existing.presentationId !== input.persistedPresentation.presentationId ||
        existing.ownerId !== input.actor.userId || existing.runId !== input.run.runId ||
        existing.stepId !== input.step.stepId || existing.payloadDigest !== input.serverValidatedAnswerDigest) {
      block("REPLAY_CONFLICT");
    }
    attemptId = existing.attemptId;
    operation = "reuse";
  } else if (input.run.status !== "in_progress" ||
             input.run.expectedStepIds[input.run.answeredStepCount] !== input.step.stepId) {
    block("INVALID_CONTEXT");
  }
  return {
    contract: V4108_CAPTURE_VERSION,
    operation,
    attemptId,
    presentationId: input.persistedPresentation.presentationId,
    runId: input.run.runId,
    stepId: input.step.stepId,
    ownerId: input.actor.userId,
    serverValidatedAnswerDigest: input.serverValidatedAnswerDigest,
    expectedPublicProof: proof.publicContentDigest,
    requiredAtomicLabProcedure: "submit_linked_answer_v4106",
    databaseWritePerformed: false,
    browserDisplayAttested: false,
    historicalDeltaAttested: false,
    scoringEnabled: false,
  };
}
