import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {assessSourceHandoffV41013} from "../lib/learning/v41013-handoff-readiness.ts";

const owner="a9130000-0000-4000-8000-000000000001";
const foreign="a9130000-0000-4000-8000-000000000002";
const mission="c9130000-0000-4000-8000-000000000001";
const run={id:"b9130000-0000-4000-8000-000000000001",user_id:owner,mission_id:mission,
 content_release_id:"culture-g-v3",status:"in_progress"};
const steps=[0,1,2,3].map(i=>({
 id:"d9130000-0000-4000-8000-"+String(i).padStart(12,"0"),
 mission_id:mission,role:i===0?"discovery":"challenge",
 interaction_id:i===0?null:"e9130000-0000-4000-8000-"+String(i).padStart(12,"0"),
}));
const versions=steps.slice(1).map(x=>x.interaction_id as string);
const attempt=(i:number,changes:Record<string,unknown>={})=>({
 id:"f9130000-0000-4000-8000-"+String(i).padStart(12,"0"),
 user_id:owner,mission_run_id:run.id,mission_step_id:steps[i].id,
 interaction_id:steps[i].interaction_id as string,
 content_release_id:run.content_release_id,presentation_id:null,...changes,
});
const base={verifiedUserId:owner,memberRole:"owner" as const,
 run,orderedSteps:steps,canonicalAttempts:[attempt(1)],versionedInteractionIds:versions};
let passed=0;
function test(name:string,fn:()=>void){try{fn();passed++;}catch(error){throw new Error(name,{cause:error});}}
function denied(name:string,change:object){
 test(name,()=>assert.throws(()=>assessSourceHandoffV41013({...base,...change}),/V41013_AUDIT_UNAVAILABLE/));
}
test("partial mission: no activation",()=>{
 const result=assessSourceHandoffV41013(base);
 assert.equal(result.expectedQuestionSteps,3);
 assert.equal(result.observedAnsweredSteps,1);
 assert.equal(result.versionedAttemptRows,1);
 assert.equal(result.missingPresentationReferences,1);
 assert.equal(result.catalogueVerifiedInteractions,3);
 assert.ok(result.blockerCodes.includes("SEPARATE_DATABASES"));
 assert.equal(result.shadowWriteAuthorized,false);
 assert.equal(result.transactionProofAttested,false);
 assert.equal(result.databaseWritePerformed,false);
 assert.equal("userId" in result,false);
});
test("full version coverage is still blocked",()=>{
 const x=assessSourceHandoffV41013({...base,canonicalAttempts:[attempt(1),attempt(2),attempt(3)]});
 assert.equal(x.observedAnsweredSteps,3);
 assert.equal(x.blockerCodes.length,5);
 assert.equal(x.scoringEnabled,false);
});
test("presentation pointer is not proof",()=>{
 const x=assessSourceHandoffV41013({...base,
 canonicalAttempts:[attempt(1,{presentation_id:"a9130000-0000-4000-8000-000000000003"})]});
 assert.equal(x.referencedPresentations,1);
 assert.equal(x.browserDisplayAttested,false);
 assert.ok(x.blockerCodes.includes("NO_PERSISTED_MISSION_PUBLIC_PROOF"));
});
test("legacy is never retroactively attested",()=>{
 const x=assessSourceHandoffV41013({...base,canonicalAttempts:[attempt(1,{content_release_id:null})]});
 assert.ok(x.blockerCodes.includes("UNVERSIONED_ATTEMPTS"));
 assert.ok(x.blockerCodes.includes("ATTEMPT_RELEASE_MISMATCH"));
});
test("missing catalogue version",()=>{
 const x=assessSourceHandoffV41013({...base,versionedInteractionIds:versions.slice(0,2)});
 assert.ok(x.blockerCodes.includes("INCOMPLETE_CATALOGUE_RELEASE"));
});
test("mismatched interaction",()=>{
 const x=assessSourceHandoffV41013({...base,canonicalAttempts:[attempt(1,{interaction_id:steps[2].interaction_id})]});
 assert.equal(x.mismatchedQuestionRows,1);
 assert.ok(x.blockerCodes.includes("ATTEMPT_STEP_MISMATCH"));
});
test("same step twice is not two distinct answers",()=>{
 const x=assessSourceHandoffV41013({...base,canonicalAttempts:[
  attempt(1),attempt(2,{mission_step_id:steps[1].id,interaction_id:steps[1].interaction_id})
 ]});
 assert.equal(x.observedAnsweredSteps,1);
 assert.ok(x.blockerCodes.includes("DUPLICATE_CANONICAL_STEP"));
});
test("non-prefix answers",()=>{
 const x=assessSourceHandoffV41013({...base,canonicalAttempts:[attempt(2)]});
 assert.equal(x.nonPrefixAttempts,true);
 assert.ok(x.blockerCodes.includes("NON_PREFIX_ATTEMPTS"));
});
denied("unprivileged",{memberRole:null});
denied("foreign actor",{verifiedUserId:foreign});
denied("foreign run",{run:{...run,user_id:foreign}});
denied("completed run",{run:{...run,status:"completed"}});
denied("missing release",{run:{...run,content_release_id:null}});
denied("foreign attempt user",{canonicalAttempts:[attempt(1,{user_id:foreign})]});
denied("foreign attempt run",{canonicalAttempts:[attempt(1,{mission_run_id:foreign})]});
denied("duplicate attempt ID",{canonicalAttempts:[attempt(1),attempt(1)]});
denied("wrong step mission",{orderedSteps:steps.map((s,i)=>i===1?{...s,mission_id:foreign}:s)});
denied("invalid interaction",{orderedSteps:steps.map((s,i)=>i===1?{...s,interaction_id:"invalid"}:s)});
denied("zero question steps",{orderedSteps:steps.slice(0,1)});
denied("duplicate step definition",{orderedSteps:[...steps,steps[1]]});
denied("oversized attempt batch",{canonicalAttempts:Array.from({length:1001},(_,i)=>
 attempt(1,{id:"f9130000-0000-4000-8000-"+String(i+1).padStart(12,"0")}))});
denied("null attempt step",{canonicalAttempts:[attempt(1,{mission_step_id:null})]});
denied("malformed presentation",{canonicalAttempts:[attempt(1,{presentation_id:"bad"})]});
const route=readFileSync("app/api/admin/v41013-audit/route.ts","utf8");
const loader=readFileSync("lib/learning/v41013-handoff-loader.ts","utf8");
const ui=readFileSync("components/admin/v41013-handoff-audit.tsx","utf8");
const official=readFileSync("app/api/attempts/route.ts","utf8");
const completion=readFileSync("app/api/mission-runs/complete/route.ts","utf8");
test("separate read-only API",()=>{
 assert.match(route,/loadAuthenticatedHandoffAuditV41013/);
 assert.match(route,/Object.keys\(body\).length !== 1/);
 assert.doesNotMatch(route,/\.(insert|upsert|update|delete|rpc)\(/);
});
test("auth and owner-scoped queries",()=>{
 assert.match(loader,/supabase.auth.getUser\(\)/);
 assert.match(loader,/admin_members_v1/);
 assert.match(loader,/\.eq\("id",missionRunId\)\.eq\("user_id",user.id\)/);
 assert.match(loader,/\.eq\("user_id",user.id\)\.eq\("mission_run_id",run.id\)/);
 assert.match(loader,/enabledCompletionReadOnlyV41012/);
});
test("metadata only and query bounds",()=>{
 assert.doesNotMatch(loader,/answer_payload|solution_payload|is_correct|response_time_ms/);
 assert.doesNotMatch(loader,/\.(insert|update|upsert|delete|rpc)\(/);
 assert.match(loader,/\.limit\(1001\)/);
});
test("UI refuses scoring",()=>{
 assert.match(ui,/x.scoringEnabled===false/);
 assert.match(ui,/x.transactionProofAttested===false/);
 assert.match(ui,/Auditer le raccordement V4.10.13/);
});
test("official API untouched",()=>{
 assert.doesNotMatch(official,/V41013|v41013/);
 assert.doesNotMatch(completion,/V41013|v41013/);
});
console.log("PASS V4.10.13: "+passed+" real-source handoff assertions, read-only and blocked");
