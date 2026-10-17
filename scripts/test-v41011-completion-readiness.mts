import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {observeAuthenticatedCompletionV41011} from "../lib/learning/v41011-completion-observation.ts";

const actor="a8110000-0000-4000-8000-000000000001";
const s1="b8110000-0000-4000-8000-000000000001",s2="b8110000-0000-4000-8000-000000000002";
const mission="c8110000-0000-4000-8000-000000000001";
const interaction1="d8110000-0000-4000-8000-000000000001";
const interaction2="d8110000-0000-4000-8000-000000000002";
const run={id:"e8110000-0000-4000-8000-000000000001",user_id:actor,mission_id:mission,
  status:"in_progress",content_release_id:"catalog-v3"};
const steps=[
  {id:"b8110000-0000-4000-8000-000000000003",mission_id:mission,interaction_id:null,role:"discovery"},
  {id:s1,mission_id:mission,interaction_id:interaction1,role:"challenge"},
  {id:s2,mission_id:mission,interaction_id:interaction2,role:"challenge"},
];
const attempts=[{mission_step_id:s1},{mission_step_id:s2}];
const base={verifiedUserId:actor,memberRole:"owner" as const,serverFlag:"1",
  vercelEnvironment:"preview",nodeEnvironment:"production",
  versionedContentEnabled:true,run,orderedSteps:steps,recordedAttempts:attempts};
let n=0;
function pass(name:string,check:()=>unknown){check();n++;}
function blocked(name:string,values:object){pass(name,()=>assert.throws(
  ()=>observeAuthenticatedCompletionV41011({...base,...values}),/preview unavailable/
));}
pass("fully answered is NOT attested",()=>{
 const x=observeAuthenticatedCompletionV41011(base);
 assert.equal(x.status,"source_answers_observed");
 assert.equal(x.expectedInteractionCount,2);
 assert.equal(x.distinctAnsweredInteractions,2);
 assert.equal(x.attemptRecordsObserved,2);
 assert.equal(x.officialCompletionPerformed,false);
 assert.equal(x.shadowCompletionAuthorized,false);
 assert.equal(x.shadowTransactionProofChecked,false);
 assert.equal(x.browserDisplayAttested,false);
 assert.equal(x.scoringEnabled,false);
 assert.equal(x.databaseWritePerformed,false);
 assert.equal(x.sourceIsTransactionalSnapshot,false);
 assert.equal("user_id" in x,false);
 assert.equal("runId" in x,false);
});
pass("zero attempts",()=>{
 const x=observeAuthenticatedCompletionV41011({...base,recordedAttempts:[]});
 assert.equal(x.status,"no_answers_recorded");
 assert.equal(x.distinctAnsweredInteractions,0);
});
pass("partial attempts",()=>{
 const x=observeAuthenticatedCompletionV41011({...base,recordedAttempts:[{mission_step_id:s1}]});
 assert.equal(x.status,"partial_source_answers");
 assert.equal(x.distinctAnsweredInteractions,1);
});
pass("duplicate records do not become multiple interactions",()=>{
 const x=observeAuthenticatedCompletionV41011({...base,recordedAttempts:[{mission_step_id:s1},{mission_step_id:s1},{mission_step_id:s2}]});
 assert.equal(x.distinctAnsweredInteractions,2);
 assert.equal(x.attemptRecordsObserved,3);
 assert.equal(x.duplicateAttemptRecords,1);
 assert.equal(x.shadowCompletionAuthorized,false);
});
pass("admin accepted",()=>assert.equal(observeAuthenticatedCompletionV41011({...base,memberRole:"admin"}).scoringEnabled,false));
pass("local development allowed",()=>assert.equal(observeAuthenticatedCompletionV41011({...base,vercelEnvironment:undefined,nodeEnvironment:"development"}).scoringEnabled,false));
blocked("no role",{memberRole:null});
blocked("ordinary player",{memberRole:"player"});
blocked("flag missing",{serverFlag:undefined});
blocked("flag wrong",{serverFlag:"true"});
blocked("production",{vercelEnvironment:"production"});
blocked("unknown cloud env",{vercelEnvironment:undefined,nodeEnvironment:"production"});
blocked("unversioned",{versionedContentEnabled:false});
blocked("invalid actor",{verifiedUserId:"not-a-uuid"});
blocked("other owner's run",{verifiedUserId:"a8110000-0000-4000-8000-000000000002"});
blocked("run assigned elsewhere",{run:{...run,user_id:"a8110000-0000-4000-8000-000000000002"}});
blocked("completed run",{run:{...run,status:"completed"}});
blocked("cancelled run",{run:{...run,status:"cancelled"}});
blocked("missing release",{run:{...run,content_release_id:null}});
blocked("oversized release",{run:{...run,content_release_id:"x".repeat(121)}});
blocked("wrong mission",{orderedSteps:[steps[0],{...steps[1],mission_id:"c8110000-0000-4000-8000-000000000002"},steps[2]]});
blocked("reused step id",{orderedSteps:[steps[0],steps[1],steps[1]]});
blocked("stray answer step",{recordedAttempts:[{mission_step_id:"b8110000-0000-4000-8000-000000000004"}]});
blocked("null answer step",{recordedAttempts:[{mission_step_id:null}]});
blocked("future answer without first",{recordedAttempts:[{mission_step_id:s2}]});
blocked("no interactions",{orderedSteps:[steps[0]]});
blocked("empty steps",{orderedSteps:[]});
blocked("too many attempts",{recordedAttempts:Array.from({length:1001},()=>({mission_step_id:s1}))});
blocked("too many steps",{orderedSteps:Array.from({length:151},(_,i)=>steps[i%3])});
blocked("malformed interaction id",{orderedSteps:[steps[0],{...steps[1],interaction_id:"invalid"},steps[2]]});
const route=readFileSync("app/api/mission-runs/complete/route.ts","utf8");
const loader=readFileSync("lib/learning/v41011-completion-readiness-loader.ts","utf8");
pass("real API opt-in",()=>{
 assert.match(route,/v41011ReadOnlyPreview/);
 assert.match(route,/previewAuthenticatedCompletionV41011/);
});
pass("no falsely successful completion",()=>{
 assert.match(route,/V41011_SHADOW_COMPLETION_NOT_ATTESTED/);
 assert.match(route,/status: 409/);
});
pass("preview comes before XP and official run lookup",()=>{
 const preview=route.indexOf("V4.10.11 optional read-only completion observation");
 const runLookup=route.indexOf("// 3. Retrieve Mission run");
 assert.ok(preview>0 && runLookup>preview);
 assert.ok(route.indexOf("previewAuthenticatedCompletionV41011",preview)<runLookup);
});
pass("caller identity comes from auth",()=>{
 assert.match(route,/supabase\\.auth\\.getUser\\(\\)/);
 assert.match(loader,/verifiedUserId/);
 assert.match(loader,/admin_members_v1/);
 assert.match(loader,/\\.eq\\("user_id", verifiedUserId\\)/);
});
pass("no writes in loader",()=>{
 assert.doesNotMatch(loader,/\\.(insert|update|upsert|delete|rpc)\\(/);
});
pass("flag is preview-only",()=>{
 assert.match(loader,/V41011_COMPLETION_READONLY_PREVIEW/);
 assert.match(loader,/VERCEL_ENV/);
});
console.log("PASS V4.10.11: "+n+" authenticated completion readiness safety assertions, no mutation");
