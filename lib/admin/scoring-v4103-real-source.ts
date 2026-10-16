/**
 * Eurésia V4.10.3 — Pure read-only inspector of the actual mission/attempt schema.
 * A persisted content-version match is NOT proof of which options were displayed.
 * NEVER produces calibrated scores, historical deltas or a production-ready decision.
 */
export type RealRunV4103 = Readonly<{
  id: string; userId: string; missionId: string; contentReleaseId: string;
}>;
export type RealStepV4103 = Readonly<{
  id: string; missionId: string; interactionId: string | null; position: number;
}>;
export type RealAttemptV4103 = Readonly<{
  id: string; userId: string; missionRunId: string; missionStepId: string | null;
  interactionId: string; knowledgeNodeId: string; interactionType: string;
  interactionDifficulty: number; contentReleaseId: string | null; presentationId: string | null;
}>;
export type RealQuestionVersionV4103 = Readonly<{
  releaseId: string; interactionId: string; knowledgeNodeId: string;
  interactionType: string; baseDifficulty: number; publicPayload: unknown;
}>;
export type RealEvidenceSummaryV4103 = Readonly<{
  examinedMissions: number;
  recordedAnswers: number;
  pinnedVersionAnswers: number;
  verifiedMetadataAnswers: number;
  qcmAnswers: number;
  qcmWithValidatedVersionOptions: number;
  presentationReferences: number;
  historicallyAttestedPresentations: 0;
  completeMetadataMissions: number;
  issues: Readonly<{
    missingOrWrongRelease: number;
    missingOrMismatchedVersion: number;
    missingOrUnexpectedSteps: number;
    ownerOrDuplicateConflicts: number;
    qcmOptionMetadataMissing: number;
  }>;
  canClaimHistoricalV4Delta: false;
  canEnableV4PlayerScoring: false;
  exactDisplayedOptionsAttested: false;
}>;

const key = (...parts: string[]) => JSON.stringify(parts);
const finiteInteger = (n: number) => Number.isInteger(n) && Number.isFinite(n);
const publicQcmOptionsValid = (payload: unknown): boolean => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  const options = (payload as {options?: unknown}).options;
  if (!Array.isArray(options) || options.length < 3 || options.length > 20) return false;
  const ids = new Set<string>();
  for (const option of options) {
    if (!option || typeof option !== "object" || Array.isArray(option)) return false;
    const row = option as {id?: unknown; label?: unknown};
    if (typeof row.id !== "string" || !row.id || typeof row.label !== "string" || !row.label.trim() ||
        ids.has(row.id)) return false;
    ids.add(row.id);
  }
  return true;
};

/** Never consumes answer_payload, user profiles, private solutions or XP. */
export function inspectRealMissionEvidenceV4103(
  runs: readonly RealRunV4103[],
  attempts: readonly RealAttemptV4103[],
  steps: readonly RealStepV4103[],
  versions: readonly RealQuestionVersionV4103[],
): RealEvidenceSummaryV4103 {
  if (runs.length > 25 || attempts.length > 500 || steps.length > 500 || versions.length > 500) {
    throw new Error("Read-only audit bounds exceeded");
  }
  const runById = new Map(runs.map(run => [run.id, run]));
  if (runById.size !== runs.length || runs.some(run => !run.id || !run.userId || !run.missionId || !run.contentReleaseId)) {
    throw new Error("Incomplete mission inventory");
  }
  if (attempts.some(attempt => !runById.has(attempt.missionRunId))) {
    throw new Error("Unscoped answer in audit");
  }
  const versionsByKey = new Map<string, RealQuestionVersionV4103>();
  const ambiguousVersions = new Set<string>();
  for (const version of versions) {
    const k = key(version.releaseId, version.interactionId);
    if (versionsByKey.has(k)) ambiguousVersions.add(k);
    else versionsByKey.set(k, version);
  }
  const stepsByMission = new Map<string, RealStepV4103[]>();
  for (const step of steps) {
    const set = stepsByMission.get(step.missionId) ?? [];
    set.push(step);
    stepsByMission.set(step.missionId, set);
  }
  const attemptsByRun = new Map<string, RealAttemptV4103[]>();
  for (const attempt of attempts) {
    const set = attemptsByRun.get(attempt.missionRunId) ?? [];
    set.push(attempt);
    attemptsByRun.set(attempt.missionRunId, set);
  }
  let pinnedVersionAnswers = 0;
  let verifiedMetadataAnswers = 0;
  let qcmAnswers = 0;
  let qcmWithValidatedVersionOptions = 0;
  let presentationReferences = 0;
  let completeMetadataMissions = 0;
  let missingOrWrongRelease = 0;
  let missingOrMismatchedVersion = 0;
  let missingOrUnexpectedSteps = 0;
  let ownerOrDuplicateConflicts = 0;
  let qcmOptionMetadataMissing = 0;
  const seenAttemptIds = new Set<string>();
  for (const run of runs) {
    const runSteps = (stepsByMission.get(run.missionId) ?? []).filter(step => step.interactionId !== null)
      .sort((a,b) => a.position-b.position || a.id.localeCompare(b.id));
    const ownAttempts = attemptsByRun.get(run.id) ?? [];
    const stepById = new Map(runSteps.map(step => [step.id, step]));
    const matchedStepIds = new Set<string>();
    let clean = runSteps.length > 0 && stepById.size === runSteps.length &&
      new Set(runSteps.map(s => s.position)).size === runSteps.length;
    if (!clean || runSteps.length !== ownAttempts.length) {
      missingOrUnexpectedSteps++;
      clean = false;
    }
    for (const attempt of ownAttempts) {
      const step = stepById.get(attempt.missionStepId ?? "");
      if (!step || step.interactionId !== attempt.interactionId ||
          matchedStepIds.has(attempt.missionStepId ?? "")) {
        missingOrUnexpectedSteps++;
        clean = false;
      } else matchedStepIds.add(step.id);
      if (!attempt.id || seenAttemptIds.has(attempt.id) || attempt.userId !== run.userId ||
          !attempt.knowledgeNodeId || !attempt.interactionId) {
        ownerOrDuplicateConflicts++;
        clean = false;
      }
      seenAttemptIds.add(attempt.id);
      if (attempt.presentationId) presentationReferences++;
      if (attempt.interactionType === "qcm") qcmAnswers++;
      if (!attempt.contentReleaseId || attempt.contentReleaseId !== run.contentReleaseId) {
        missingOrWrongRelease++;
        clean = false;
        continue;
      }
      pinnedVersionAnswers++;
      const vKey = key(run.contentReleaseId, attempt.interactionId);
      const version = versionsByKey.get(vKey);
      if (!version || ambiguousVersions.has(vKey) ||
          version.knowledgeNodeId !== attempt.knowledgeNodeId ||
          version.interactionType !== attempt.interactionType ||
          !finiteInteger(attempt.interactionDifficulty) ||
          !finiteInteger(version.baseDifficulty) ||
          version.baseDifficulty !== attempt.interactionDifficulty) {
        missingOrMismatchedVersion++;
        clean = false;
        continue;
      }
      verifiedMetadataAnswers++;
      if (attempt.interactionType === "qcm") {
        if (publicQcmOptionsValid(version.publicPayload)) qcmWithValidatedVersionOptions++;
        else {
          qcmOptionMetadataMissing++;
          clean = false;
        }
      }
    }
    if (clean && matchedStepIds.size === runSteps.length) completeMetadataMissions++;
  }
  return {
    examinedMissions: runs.length,
    recordedAnswers: attempts.length,
    pinnedVersionAnswers,
    verifiedMetadataAnswers,
    qcmAnswers,
    qcmWithValidatedVersionOptions,
    presentationReferences,
    // A presentationId — even when present — does not attest actual displayed options.
    historicallyAttestedPresentations: 0,
    completeMetadataMissions,
    issues: {missingOrWrongRelease,missingOrMismatchedVersion,missingOrUnexpectedSteps,
      ownerOrDuplicateConflicts,qcmOptionMetadataMissing},
    canClaimHistoricalV4Delta: false,
    canEnableV4PlayerScoring: false,
    exactDisplayedOptionsAttested: false,
  };
}
