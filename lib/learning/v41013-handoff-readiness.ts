/**
 * V4.10.13: strictly read-only source metadata audit.
 * Never returns a V4 scoring authority or a cross-database transaction claim.
 */
export type HandoffBlockerV41013 =
  | "SEPARATE_DATABASES"
  | "NO_ATOMIC_CANONICAL_AND_SHADOW_WRITE"
  | "NO_PERSISTED_MISSION_PUBLIC_PROOF"
  | "NO_CAUSAL_SNAPSHOTS"
  | "CALIBRATION_UNVERIFIED"
  | "INCOMPLETE_CATALOGUE_RELEASE"
  | "UNVERSIONED_ATTEMPTS"
  | "ATTEMPT_RELEASE_MISMATCH"
  | "ATTEMPT_STEP_MISMATCH"
  | "DUPLICATE_CANONICAL_STEP"
  | "NON_PREFIX_ATTEMPTS";

export type SourceRunV41013 = Readonly<{
  id: string; user_id: string; mission_id: string;
  content_release_id: string | null; status: string;
}>;
export type SourceStepV41013 = Readonly<{
  id: string; mission_id: string; interaction_id: string | null;
  role: string | null;
}>;
export type SourceAttemptV41013 = Readonly<{
  id: string; user_id: string; mission_run_id: string | null;
  mission_step_id: string | null; interaction_id: string;
  content_release_id: string | null; presentation_id: string | null;
}>;

const ID = /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const validId = (v: unknown): v is string => typeof v === "string" && ID.test(v);
const unavailable = (): never => { throw new Error("V41013_AUDIT_UNAVAILABLE"); };

export function assessSourceHandoffV41013(input: Readonly<{
  verifiedUserId: string;
  memberRole: "owner" | "admin" | null;
  run: SourceRunV41013;
  orderedSteps: readonly SourceStepV41013[];
  canonicalAttempts: readonly SourceAttemptV41013[];
  versionedInteractionIds: readonly string[];
}>) {
  const { verifiedUserId, memberRole, run, orderedSteps, canonicalAttempts, versionedInteractionIds } = input;
  if (!validId(verifiedUserId) || (memberRole !== "owner" && memberRole !== "admin") ||
      !run || !validId(run.id) || !validId(run.user_id) || !validId(run.mission_id) ||
      run.user_id !== verifiedUserId || run.status !== "in_progress" ||
      typeof run.content_release_id !== "string" || run.content_release_id.length < 1 ||
      run.content_release_id.length > 120 ||
      !Array.isArray(orderedSteps) || orderedSteps.length < 1 || orderedSteps.length > 150 ||
      !Array.isArray(canonicalAttempts) || canonicalAttempts.length > 1000 ||
      !Array.isArray(versionedInteractionIds) || versionedInteractionIds.length > 100) unavailable();
  if (orderedSteps.some(s => !validId(s.id) || s.mission_id !== run.mission_id ||
      (s.interaction_id !== null && !validId(s.interaction_id))) ||
      new Set(orderedSteps.map(s => s.id)).size !== orderedSteps.length) unavailable();

  const answerSteps = orderedSteps.filter(s => s.role !== "discovery" && s.interaction_id !== null);
  if (answerSteps.length < 1 || answerSteps.length > 100) unavailable();
  const answerIds = answerSteps.map(s => s.id);
  const expected = new Map(answerSteps.map(s => [s.id, s.interaction_id]));
  const uniqueQuestions = [...new Set(answerSteps.map(s => s.interaction_id as string))];
  if (versionedInteractionIds.some(id => !validId(id)) ||
      new Set(versionedInteractionIds).size !== versionedInteractionIds.length) unavailable();
  const versioned = new Set(versionedInteractionIds);
  const uniqueAttempts = new Set<string>();
  const answeredSteps = new Set<string>();

  let versionedAttempts = 0;
  let releaseMismatchRows = 0;
  let referencedPresentations = 0;
  let mismatchedQuestionRows = 0;
  let duplicateStepRows = 0;

  for (const attempt of canonicalAttempts) {
    // Never turn a foreign owner, foreign run or repeated event ID into a metric.
    if (!validId(attempt.id) || !validId(attempt.user_id) ||
        attempt.user_id !== verifiedUserId || attempt.mission_run_id !== run.id ||
        !validId(attempt.mission_step_id) || !validId(attempt.interaction_id) ||
        (attempt.presentation_id !== null && !validId(attempt.presentation_id)) ||
        uniqueAttempts.has(attempt.id)) unavailable();
    uniqueAttempts.add(attempt.id);
    if (expected.get(attempt.mission_step_id) !== attempt.interaction_id) mismatchedQuestionRows++;
    if (answeredSteps.has(attempt.mission_step_id)) duplicateStepRows++;
    answeredSteps.add(attempt.mission_step_id);
    if (attempt.content_release_id !== null) versionedAttempts++;
    if (attempt.content_release_id !== run.content_release_id) releaseMismatchRows++;
    if (attempt.presentation_id !== null) referencedPresentations++;
  }
  let gapFound = false;
  let nonPrefixAttempts = false;
  for (const id of answerIds) {
    if (!answeredSteps.has(id)) gapFound = true;
    else if (gapFound) nonPrefixAttempts = true;
  }
  const verifiedCatalogue = uniqueQuestions.filter(id => versioned.has(id)).length;
  const blockers: HandoffBlockerV41013[] = [
    "SEPARATE_DATABASES",
    "NO_ATOMIC_CANONICAL_AND_SHADOW_WRITE",
    "NO_PERSISTED_MISSION_PUBLIC_PROOF",
    "NO_CAUSAL_SNAPSHOTS",
    "CALIBRATION_UNVERIFIED",
  ];
  if (verifiedCatalogue !== uniqueQuestions.length) blockers.push("INCOMPLETE_CATALOGUE_RELEASE");
  if (versionedAttempts !== canonicalAttempts.length) blockers.push("UNVERSIONED_ATTEMPTS");
  if (releaseMismatchRows > 0) blockers.push("ATTEMPT_RELEASE_MISMATCH");
  if (mismatchedQuestionRows > 0) blockers.push("ATTEMPT_STEP_MISMATCH");
  if (duplicateStepRows > 0) blockers.push("DUPLICATE_CANONICAL_STEP");
  if (nonPrefixAttempts) blockers.push("NON_PREFIX_ATTEMPTS");

  return {
    version: "v41013-source-handoff-readiness-v1" as const,
    mode: "blocked" as const,
    expectedQuestionSteps: answerSteps.length,
    observedAnsweredSteps: answerIds.filter(id => answeredSteps.has(id)).length,
    canonicalAttemptRows: canonicalAttempts.length,
    versionedAttemptRows: versionedAttempts,
    missingVersionedAttemptRows: canonicalAttempts.length - versionedAttempts,
    releaseMismatchRows,
    mismatchedQuestionRows,
    duplicateStepRows,
    referencedPresentations,
    missingPresentationReferences: canonicalAttempts.length - referencedPresentations,
    catalogueDistinctInteractions: uniqueQuestions.length,
    catalogueVerifiedInteractions: verifiedCatalogue,
    nonPrefixAttempts,
    blockerCodes: blockers,
    browserDisplayAttested: false as const,
    transactionProofAttested: false as const,
    causalBeforeAfterAttested: false as const,
    atomicSameDatabaseHandoffAvailable: false as const,
    sourceIsSingleTransactionalSnapshot: false as const,
    shadowWriteAuthorized: false as const,
    scoringEnabled: false as const,
    officialCompletionPerformed: false as const,
    databaseWritePerformed: false as const,
  };
}
