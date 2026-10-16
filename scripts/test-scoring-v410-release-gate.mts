import assert from "node:assert/strict";
import { assessScoringReadinessV410, V410_OBSERVED_EVIDENCE_2026_10_16, type ScoringReadinessV410 } from "../lib/learning/scoring-v410-release-gate.ts";
const defaults = assessScoringReadinessV410(V410_OBSERVED_EVIDENCE_2026_10_16);
assert.equal(defaults.allowed, false);
assert.equal(defaults.mode, "blocked");
assert.equal(defaults.reasons.length, 10);
const all: ScoringReadinessV410 = {
  approvedModelVersion: "approved-test-model",
  calibrationHoldoutPassed: true,
  minimumIndependentPlayersMet: true,
  formatDifficultyCoverageMet: true,
  immutablePresentationEvidenceVerified: true,
  transactionConcurrencyQaPassed: true,
  rowSecurityAndAccessQaPassed: true,
  rollbackDrillPassed: true,
  productionSnapshotBackupVerified: true,
  ownerApprovedRollout: true,
};
assert.equal(assessScoringReadinessV410(all).allowed, true);
for (const key of Object.keys(all) as (keyof ScoringReadinessV410)[]) {
  const blocked = { ...all, [key]: key === "approvedModelVersion" ? null : false };
  const result = assessScoringReadinessV410(blocked);
  assert.equal(result.allowed, false, `Missing gate ${key} must refuse rollout`);
  assert.equal(result.reasons.length, 1);
}
assert.deepEqual(assessScoringReadinessV410(all), assessScoringReadinessV410(all));
console.log("PASS V4.10: fail-closed release gate, all 10 safety criteria, repeatability");
