/**
 * Eurésia V4.9.4 — future snapshot contract proposal, PURE and unpersisted.
 * Structural validity does not authenticate database provenance. This module
 * MUST NOT turn V0.1 post-event history into a fabricated before/after delta.
 */

export type ProposedSnapshotV494 = Readonly<{
  schemaVersion: "v4.9.4-proposal-1";
  kind: "synthetic_fixture" | "future_persisted_contract";
  boundary: "before_first_answer" | "after_last_authoritative_answer";
  userId: string;
  missionRunId: string;
  modelVersion: string;
  configFingerprint: string;
  /** Immutable proof of which source events contributed to this calculation. */
  evidenceFingerprint: string;
  capturedAt: string;
  /** One global score on the scale of this precise version, not an XP value. */
  globalRating: number | null;
}>;

export type ProposedPairAssessmentV494 = Readonly<{
  structurallyComparable: boolean;
  /** Permitted only for deliberately synthetic examples, never for player history. */
  syntheticExampleDelta: number | null;
  historicalDelta: null;
  historicallyAttested: false;
  issues: readonly string[];
}>;

const time = (value: string) => Number.isFinite(Date.parse(value)) ? Date.parse(value) : null;
const validScore = (value: number | null) => value === null || (Number.isFinite(value) && value >= 0 && value <= 1000);

/**
 * The future transactional capture mechanism must attest persistence,
 * exclusivity, revision ordering and idempotence. Pure client values cannot.
 */
export function assessProposedSnapshotPairV494(
  before: ProposedSnapshotV494 | null,
  after: ProposedSnapshotV494 | null,
): ProposedPairAssessmentV494 {
  const issues: string[] = [];
  if (!before || !after) {
    return { structurallyComparable: false, syntheticExampleDelta: null, historicalDelta: null,
      historicallyAttested: false, issues: ["Un état avant ou après est absent."] };
  }
  if (before.schemaVersion !== "v4.9.4-proposal-1" || after.schemaVersion !== "v4.9.4-proposal-1") {
    issues.push("Version du contrat non reconnue.");
  }
  if (before.boundary !== "before_first_answer" || after.boundary !== "after_last_authoritative_answer") {
    issues.push("Frontières de capture incorrectes.");
  }
  if (!before.userId || !before.missionRunId || before.userId !== after.userId || before.missionRunId !== after.missionRunId) {
    issues.push("Propriétaire ou mission incompatibles.");
  }
  if (!before.modelVersion || before.modelVersion !== after.modelVersion
    || !before.configFingerprint || before.configFingerprint !== after.configFingerprint) {
    issues.push("Versions de modèle ou paramétrages incompatibles.");
  }
  if (before.kind !== after.kind) issues.push("Nature de provenance différente.");
  if (!before.evidenceFingerprint || !after.evidenceFingerprint) issues.push("Traçabilité des preuves absente.");
  const earlier = time(before.capturedAt), later = time(after.capturedAt);
  if (earlier === null || later === null || later < earlier) issues.push("Horodatages incompatibles.");
  if (!validScore(before.globalRating) || !validScore(after.globalRating)) issues.push("Score en dehors des bornes.");
  if (before.globalRating === null || after.globalRating === null) issues.push("Score global non disponible.");
  const comparable = issues.length === 0;
  return {
    structurallyComparable: comparable,
    // Even with identical IDs and valid timestamps, these two JSON objects
    // are NOT an authoritative historical before/after capture.
    syntheticExampleDelta: comparable && before.kind === "synthetic_fixture"
      && before.globalRating !== null && after.globalRating !== null
      ? Math.round((after.globalRating - before.globalRating) * 100) / 100 : null,
    historicalDelta: null,
    historicallyAttested: false,
    issues,
  };
}
