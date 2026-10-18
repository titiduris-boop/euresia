import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {prepareLiveReadOnlyPreflightV4108} from "../lib/learning/v4108-live-preflight.ts";

const actor="a8000000-0000-4000-8000-000000000001";
const s1="b8000000-0000-4000-8000-000000000001",s2="b8000000-0000-4000-8000-000000000002";
const interaction="d8000000-0000-4000-8000-000000000001";
const run={id:"c8000000-0000-4000-8000-000000000001",user_id:actor,mission_id:"c8000000-0000-4000-8000-000000000002",status:"in_progress",content_release_id:"catalog-v3"};
const orderedSteps=[
  {id:"b8000000-0000-4000-8000-000000000003",mission_id:run.mission_id,interaction_id:null,role:"discovery"},
  {id:s1,mission_id:run.mission_id,interaction_id:"d8000000-0000-4000-8000-000000000002",role:"challenge"},
  {id:s2,mission_id:run.mission_id,interaction_id:interaction,role:"challenge"},
];
const selectedQuestion={stepId:s2,interactionId:interaction,releaseId:"catalog-v3",publicQuestion:{
  id:interaction,interactionType:"qcm",prompt:"Question des océans ?",baseDifficulty:2,
  publicPayload:{options:[{id:"a",label:"Une réponse"},{id:"b",label:"Autre réponse"}]},
}};
const base={verifiedUserId:actor,memberRole:"owner" as const,serverFlag:"1",vercelEnvironment:"preview",
  nodeEnvironment:"production",versionedContentEnabled:true,run,orderedSteps,
  recordedAttempts:[{mission_step_id:s1}],selectedQuestion,requestedStepId:s2,requestedInteractionId:interaction};
let passed=0;
function fine(_name:string,action:()=>unknown){action();passed++}
function rejected(name:string,values:object){fine(name,()=>assert.throws(()=>prepareLiveReadOnlyPreflightV4108({...base,...values}),/preview unavailable/));}
fine("canonical preview",()=>{
  const result=prepareLiveReadOnlyPreflightV4108(base);
  assert.equal(result.status,"eligible_for_local_capture_design");
  assert.match(result.publicContentDigest,/^sha256:[a-f0-9]{64}$/);
  assert.equal(result.presentationPersisted,false);
  assert.equal(result.databaseWritePerformed,false);
  assert.equal(result.canSubmitShadowAnswer,false);
  assert.equal(result.scoringEnabled,false);
  assert.equal(result.browserDisplayAttested,false);
  assert.equal("presentationId" in result,false);
});
rejected("foreign owner",{verifiedUserId:"a8000000-0000-4000-8000-000000000002"});
rejected("not admin",{memberRole:null});
rejected("role player",{memberRole:"player"});
rejected("no flag",{serverFlag:undefined});
rejected("flag string true",{serverFlag:"true"});
rejected("production",{vercelEnvironment:"production"});
rejected("unknown env",{vercelEnvironment:undefined,nodeEnvironment:"production"});
rejected("versioning off",{versionedContentEnabled:false});
rejected("old step",{requestedStepId:s1});
rejected("foreign interaction",{requestedInteractionId:"d8000000-0000-4000-8000-000000000002"});
rejected("wrong release",{selectedQuestion:{...selectedQuestion,releaseId:"other"}});
rejected("wrong question",{selectedQuestion:{...selectedQuestion,interactionId:"d8000000-0000-4000-8000-000000000002"}});
rejected("wrong question body",{selectedQuestion:{...selectedQuestion,publicQuestion:{...selectedQuestion.publicQuestion,id:"d8000000-0000-4000-8000-000000000002"}}});
rejected("cancelled",{run:{...run,status:"cancelled"}});
rejected("completed",{run:{...run,status:"completed"}});
rejected("empty version",{run:{...run,content_release_id:null}});
rejected("foreign step mission",{orderedSteps:[orderedSteps[0],orderedSteps[1],{...orderedSteps[2],mission_id:"c8000000-0000-4000-8000-000000000003"}]});
rejected("duplicate step IDs",{orderedSteps:[orderedSteps[0],orderedSteps[1],orderedSteps[1]]});
rejected("future attempted out of order",{recordedAttempts:[{mission_step_id:s2}]});
rejected("unknown attempted step",{recordedAttempts:[{mission_step_id:"b8000000-0000-4000-8000-000000000004"}]});
rejected("no attempted steps wrong selected",{recordedAttempts:[]});
rejected("all answered",{recordedAttempts:[{mission_step_id:s1},{mission_step_id:s2}]});
fine("duplicate old attempt same step doesn't advance",()=>{
 assert.deepEqual(prepareLiveReadOnlyPreflightV4108({...base,recordedAttempts:[{mission_step_id:s1},{mission_step_id:s1}]}),prepareLiveReadOnlyPreflightV4108({...base,recordedAttempts:[{mission_step_id:s1}]}));
});
fine("local development allowed",()=>{
 assert.equal(prepareLiveReadOnlyPreflightV4108({...base,vercelEnvironment:undefined,nodeEnvironment:"development"}).scoringEnabled,false);
});
const questions=readFileSync("app/api/mission-runs/questions/route.ts","utf8");
const attempts=readFileSync("app/api/attempts/route.ts","utf8");
const loader=readFileSync("lib/learning/v4108-live-preflight-loader.ts","utf8");
for(const [name,source] of [["questions",questions],["attempts",attempts]] as const){
  fine(name+" integration",()=>{
    assert.match(source,/v4108ReadOnlyPreview/);
    assert.match(source,/previewLiveMissionV4108/);
  });
}
fine("attempts cannot return success for unpersisted answers",()=>{assert.match(attempts,/V4108_NO_PERSISTED_PRESENTATION/);assert.match(attempts,/status:409,headers:/);});
fine("routes reject forged preview keys",()=>{assert.match(questions,/Object.keys\(body\)/);assert.match(attempts,/Object.keys\(body\)/);});
fine("server identity",()=>{ assert.match(loader,/verifiedUserId/);assert.match(loader,/admin_members_v1/); assert.match(loader,/\.eq\("user_id",verifiedUserId\)/); });
fine("flag and env",()=>{assert.match(loader,/V4108_AUTH_SHADOW_LAB/);assert.match(loader,/VERCEL_ENV/);});
fine("trusted release",()=>{assert.match(loader,/resolveQuestionVersionV2/);assert.match(loader,/content_release_id/);});
fine("no write calls in loader",()=>{assert.doesNotMatch(loader,/\.(insert|update|upsert|delete|rpc)\(/)});
console.log('PASS V4.10.8.1 real-API read-only preflight: '+passed+' checks; owner, order, role, versions, no writes');
