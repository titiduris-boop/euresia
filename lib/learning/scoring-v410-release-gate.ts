/**
 * V4.10 release gate. Pure, deterministic and deny-by-default.
 * This gate NEVER activates a scoring engine or modifies players/XP.
 * A build-time preview flag is not evidence of production readiness.
 */
export type ScoringReadinessV410 = Readonly<{
  approvedModelVersion: string | null;
  calibrationHoldoutPassed: boolean;
  minimumIndependentPlayersMet: boolean;
  formatDifficultyCoverageMet: boolean;
  immutablePresentationEvidenceVerified: boolean;
  transactionConcurrencyQaPassed: boolean;
  rowSecurityAndAccessQaPassed: boolean;
  rollbackDrillPassed: boolean;
  productionSnapshotBackupVerified: boolean;
  ownerApprovedRollout: boolean;
}>;

export type ReleaseDecisionV410 = Readonly<{
  allowed: boolean;
  reasons: readonly string[];
  mode: "blocked" | "eligible_for_controlled_rollout";
}>;

export function assessScoringReadinessV410(r: ScoringReadinessV410): ReleaseDecisionV410 {
  const reasons: string[] = [];
  const checks = [
    [Boolean(r.approvedModelVersion?.trim()), "No approved, immutable model version"],
    [r.calibrationHoldoutPassed, "Independent calibration/holdout not verified"],
    [r.minimumIndependentPlayersMet, "Insufficient independent players"],
    [r.formatDifficultyCoverageMet, "Format and difficulty coverage incomplete"],
    [r.immutablePresentationEvidenceVerified, "Immutable question presentations not verified"],
    [r.transactionConcurrencyQaPassed, "Database concurrency/idempotence tests incomplete"],
    [r.rowSecurityAndAccessQaPassed, "Access-control/RLS tests incomplete"],
    [r.rollbackDrillPassed, "Rollback drill incomplete"],
    [r.productionSnapshotBackupVerified, "Production recovery point not verified"],
    [r.ownerApprovedRollout, "Rollout approval missing"],
  ] as const;
  for (const [passed, message] of checks) if (!passed) reasons.push(message);
  return { allowed: reasons.length === 0, reasons, mode: reasons.length ? "blocked" : "eligible_for_controlled_rollout" };
}

export const V410_OBSERVED_EVIDENCE_2026_10_16: ScoringReadinessV410 = Object.freeze({
  approvedModelVersion: null,
  calibrationHoldoutPassed: false,
  minimumIndependentPlayersMet: false,
  formatDifficultyCoverageMet: false,
  immutablePresentationEvidenceVerified: false,
  transactionConcurrencyQaPassed: false,
  rowSecurityAndAccessQaPassed: false,
  rollbackDrillPassed: false,
  productionSnapshotBackupVerified: false,
  ownerApprovedRollout: false,
});
