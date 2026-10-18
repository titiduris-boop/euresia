import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {summarizeScoringEvidenceV410, type ScoringEvidenceCountsV410} from "../lib/admin/scoring-v410-evidence-audit.ts";

const values: ScoringEvidenceCountsV410 = {
  totalAttempts: 485, missionAttempts: 147, versionedAttempts: 288,
  versionedMissionAttempts: 103, persistedPresentations: 0,
  qcmAttempts: 57, trueFalseAttempts: 61, shortAnswerAttempts: 367,
  completedMissions: 48,
};
const audit = summarizeScoringEvidenceV410(values);
assert.equal(audit.versionCoveragePercent, 59.4);
assert.equal(audit.missionVersionCoveragePercent, 70.1);
assert.equal(audit.persistedPresentationPercent, 0);
assert.equal(audit.formatCountsComplete, true);
assert.equal(audit.usableForHistoricalV4Delta, false);
assert.equal(audit.readyForPlayerActivation, false);
assert.ok(audit.limitations.some(v => v.includes("version de contenu")));
assert.deepEqual(summarizeScoringEvidenceV410({...values}), audit);
const empty = summarizeScoringEvidenceV410(Object.fromEntries(Object.keys(values).map(k => [k, 0])) as ScoringEvidenceCountsV410);
assert.equal(empty.versionCoveragePercent, null);
assert.equal(empty.persistedPresentationPercent, null);
assert.equal(empty.readyForPlayerActivation, false);
for (const [key, count] of [["missionAttempts", 486], ["versionedMissionAttempts", 289], ["persistedPresentations", 486], ["qcmAttempts", 486]] as const) {
  assert.throws(() => summarizeScoringEvidenceV410({...values, [key]: count}), /Inconsistent/);
}
for (const [key, count] of [["totalAttempts", -1], ["completedMissions", NaN], ["qcmAttempts", 2.5]] as const) {
  assert.throws(() => summarizeScoringEvidenceV410({...values, [key]: count}), /Invalid aggregate/);
}
assert.equal(summarizeScoringEvidenceV410({...values, versionedAttempts:485,versionedMissionAttempts:147,persistedPresentations:485}).readyForPlayerActivation,false);
const loader = readFileSync("lib/admin/scoring-v410-evidence-loader.ts", "utf8");
const page = readFileSync("app/admin/v4-lab/readiness/page.tsx", "utf8");
assert.ok(loader.indexOf("await requireAdminV1()") !== -1 && loader.indexOf("await requireAdminV1()") < loader.indexOf("createAdminClient()"), "admin check must precede service-role client");
assert.match(loader,/count:\s*"exact",\s*head:\s*true/);
assert.doesNotMatch(loader+page,/\.(?:insert|upsert|update|delete|rpc)\s*\(/,"readiness page must be read-only");
assert.doesNotMatch(loader+page,/answer_payload|\.auth\.admin|SUPABASE_SECRET_KEY|process\.env\.SUPABASE_SECRET_KEY/i);
assert.match(page,/Suspense/);
assert.match(page,/assessScoringReadinessV410/);
assert.match(page,/activation interdite/i);
console.log("PASS V4.10 evidence audit: aggregate consistency, fail-closed, admin and read-only checks");
