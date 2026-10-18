import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {enabledCompletionReadOnlyV41012} from "../lib/learning/v41012-completion-preview-guard.ts";
import {assessScoringReadinessV410,V410_OBSERVED_EVIDENCE_2026_10_16} from "../lib/learning/scoring-v410-release-gate.ts";

let checks=0;
function test(name:string,fn:()=>void){try{fn();checks++;}catch(e){throw new Error(name,{cause:e});}}
test("V4.10 release cannot activate current player scores",()=>{
  const result=assessScoringReadinessV410(V410_OBSERVED_EVIDENCE_2026_10_16);
  assert.equal(result.allowed,false);
  assert.equal(result.mode,"blocked");
  assert.equal(result.reasons.length,10);
});
test("admin shadow preview cannot activate on production",()=>{
  for(const flag of [undefined,"1","true","0"]){
    assert.equal(enabledCompletionReadOnlyV41012({
      flag,vercelEnvironment:"production",nodeEnvironment:"production",
    }),false);
  }
  assert.equal(enabledCompletionReadOnlyV41012({
    flag:"1",vercelEnvironment:"preview",nodeEnvironment:"production",
  }),true);
});
const attempts=readFileSync("app/api/attempts/route.ts","utf8");
const completion=readFileSync("app/api/mission-runs/complete/route.ts","utf8");
const adminAudit=readFileSync("app/api/admin/v41013-audit/route.ts","utf8");
const adminLoader=readFileSync("lib/learning/v41013-handoff-loader.ts","utf8");
test("the authoritative answer handler remains V0",()=>{
  assert.match(attempts,/rebuildKnowledgeRatingV0/);
  assert.doesNotMatch(attempts,/rebuildKnowledgeRatingV4|applyV4Scoring/);
  assert.match(attempts,/v4108ReadOnlyPreview/);
  assert.match(attempts,/V4108_NO_PERSISTED_PRESENTATION/);
});
test("mission completion remains V0 with refusal of V4 preview",()=>{
  assert.match(completion,/ensure_mission_completion_xp_v1/);
  assert.match(completion,/rebuildKnowledgeRatingV0/);
  assert.match(completion,/V41011_SHADOW_COMPLETION_NOT_ATTESTED/);
  assert.match(completion,/status: 409/);
});
test("production shadow audit never modifies source tables",()=>{
  assert.doesNotMatch(adminAudit,/\.(insert|update|upsert|delete|rpc)\(/);
  assert.doesNotMatch(adminLoader,/\.(insert|update|upsert|delete|rpc)\(/);
  assert.match(adminLoader,/enabledCompletionReadOnlyV41012/);
});
console.log("PASS V4.10 production boundary: "+checks+" fail-closed release and V0 legacy safety checks");
