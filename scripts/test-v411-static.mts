import {readFileSync} from "node:fs";
import assert from "node:assert/strict";

const read = path => readFileSync(new URL("../"+path,import.meta.url),"utf8");
const sql=read("supabase/migrations/20261017201952_v411_atomic_presentation_shadow.sql");
const v412Migration=read("supabase/migrations/20261017210357_v412_shadow_legacy_compatibility.sql");
const questions=read("app/api/mission-runs/questions/route.ts");
const attempts=read("app/api/attempts/route.ts");
const runner=read("components/mission-runner.tsx");
const gate=read("lib/learning/scoring-v410-release-gate.ts");
const v412=read("app/api/admin/v411-shadow/route.ts");
const complete=read("app/api/mission-runs/complete/route.ts");

for(const table of ["v411_mission_presentations","v411_shadow_attempt_events"]){
 assert.match(sql,new RegExp("CREATE TABLE public\\."+table));
 assert.match(sql,new RegExp("ALTER TABLE public\\."+table+" ENABLE ROW LEVEL SECURITY"));
}
assert.match(sql,/UNIQUE \(mission_run_id, mission_step_id\)/);
assert.match(sql,/ON CONFLICT \(mission_run_id,mission_step_id\) DO NOTHING/);
assert.match(sql,/public_content_digest/);
assert.match(sql,/CREATE TRIGGER v411_attempt_atomic_shadow[\s\S]*AFTER INSERT ON public\.attempts/);
assert.match(sql,/NEW\.v411_presentation_id IS NOT NULL/);
assert.match(v412Migration,/CREATE OR REPLACE FUNCTION public\.v411_require_issued_evidence/);
assert.match(v412Migration,/Null V4\.11 references are legitimate official V0\.1 writes/);
assert.match(v412Migration,/FOR UPDATE/);
assert.match(v412Migration,/RETURN NEW/);
assert.doesNotMatch(v412Migration,/RAISE EXCEPTION 'V4\.11 receipt missing/);

assert.match(sql,/v411_attempt_requires_receipt/);
assert.match(sql,/V4\.11 refuses retrospective receipts for existing answers/);
assert.match(sql,/Duplicate mission step in issuance/);
assert.match(sql,/FOR UPDATE/);
assert.match(sql,/REVOKE ALL ON TABLE[\s\S]*FROM PUBLIC, anon, authenticated/);
assert.match(sql,/GRANT EXECUTE ON FUNCTION public\.v411_issue_presentations\(uuid,uuid,jsonb\)[\s\S]*TO service_role/);
assert.doesNotMatch(sql,/UPDATE\s+public\.user_(?:global|domain)_ratings|DELETE\s+FROM\s+public\.attempts/i);
assert.match(questions,/process\.env\.V411_CAPTURE_ENABLED === "1"/);
assert.match(questions,/admin\.rpc\("v411_issue_presentations"/);
assert.match(questions,/publicQuestionProofV4107/);
assert.match(questions,/Previously started V0 sessions are grandfathered in/);
assert.match(v412,/calculateVerifiedShadowV412/);
assert.match(v412,/officialScoringChanged:false/);
assert.match(runner,/v411PresentationId/); 
assert.match(attempts,/v411_presentation_id:v411PresentationId/);
assert.match(attempts,/rebuildKnowledgeStateV0/);
assert.match(complete,/rebuildKnowledgeRatingV0/);
assert.match(gate,/ownerApprovedRollout: false/);
console.log("PASS V4.11 static integrity: RLS, immutable receipts, atomic event, opt-in and V0 boundaries");
