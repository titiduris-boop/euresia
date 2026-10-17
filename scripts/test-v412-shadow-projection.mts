import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {calculateVerifiedShadowV412,assertCompleteShadowRunCoverageV412} from "../lib/learning/v412-shadow-projection.ts";
import {publicQuestionProofV4107} from "../lib/learning/v4107-public-proof.ts";

const uid="a9120000-0000-4000-8000-000000000001";
const run="b9120000-0000-4000-8000-000000000001";
const step="c9120000-0000-4000-8000-000000000001";
const interaction="d9120000-0000-4000-8000-000000000001";
const node="e9120000-0000-4000-8000-000000000001";
const chapter="f9120000-0000-4000-8000-000000000001";
const theme="a9120000-0000-4000-8000-000000000002";
const domain="b9120000-0000-4000-8000-000000000002";
const presentation="c9120000-0000-4000-8000-000000000002";
const attempt="d9120000-0000-4000-8000-000000000002";
const release="culture-g-v3";
const publicQuestion={
  id:interaction,interactionType:"qcm",prompt:"Quel est le résultat de deux plus deux ?",
  publicPayload:{options:[
   {id:"c",label:"Trois"},{id:"q",label:"Quatre"},{id:"s",label:"Six"}
  ]},baseDifficulty:2
};
const digest=(v:string)=>"sha256:"+createHash("sha256").update(v,"utf8").digest("hex");
const proof=publicQuestionProofV4107({missionRunId:run,missionStepId:step,releaseId:release,question:publicQuestion});
const base={
  actorId:uid,
  events:[{attempt_id:attempt,presentation_id:presentation,user_id:uid,
    event_digest:digest(attempt+":"+uid+":"+proof.publicContentDigest+":true:1"),
    observed_at:"2026-10-17T22:00:02.000Z"}],
  attempts:[{id:attempt,user_id:uid,mission_run_id:run,mission_step_id:step,interaction_id:interaction,
    knowledge_node_id:node,content_release_id:release,v411_presentation_id:presentation,interaction_type:"qcm",
    interaction_difficulty:2,is_correct:true,hint_used:false,attempt_number:1,created_at:"2026-10-17T22:00:01.000Z"}],
  presentations:[{id:presentation,user_id:uid,mission_run_id:run,mission_step_id:step,interaction_id:interaction,
    release_id:release,public_question:publicQuestion,public_content_digest:proof.publicContentDigest,
    proof_version:"v4107-utf8-length-v1",issued_at:"2026-10-17T22:00:00.000Z"}],
  nodes:[{id:node,chapter_id:chapter,importance:3}],
  chapters:[{id:chapter,theme_id:theme}],
  themes:[{id:theme,domain_id:domain}],
  steps:[{id:step,role:"reactivation"}],
  versions:[{release_id:release,interaction_id:interaction,knowledge_node_id:node}],
};
let passed=0;
const test=(label:string,fun:()=>void)=>{try{fun();passed++;}catch(err){throw new Error("V4.12 test failed: "+label,{cause:err})}};
const deny=(name:string,update:object)=>test(name,()=>assert.throws(()=>calculateVerifiedShadowV412({...base,...update}),/V4.12 proof mismatch|V4.10.7/i));
test("one authentic canonical event scores only in shadow",()=>{
 const res=calculateVerifiedShadowV412(base);
 assert.equal(res.eventsValidated,1);
 assert.equal(res.eventsScored,1);
 assert.equal(res.officialScoringChanged,false);
 assert.equal(res.domains[0]?.distinctKnowledge,1);
 assert.equal(res.domains[0]?.status,"provisional");
 assert.equal(res.global?.domainCount,1);
});
test("deterministic replay",()=>assert.deepEqual(calculateVerifiedShadowV412(base),calculateVerifiedShadowV412(base)));
test("empty events return no invented score",()=>{
 const empty={...base,events:[],attempts:[],presentations:[]};
 const res=calculateVerifiedShadowV412(empty);
 assert.equal(res.eventsValidated,0);
 assert.equal(res.global,null);
});
deny("do not fabricate changed answer",{
 attempts:[{...base.attempts[0],is_correct:false}],
});
deny("do not accept alternate public options",{
 presentations:[{...base.presentations[0],
  public_question:{...publicQuestion,publicPayload:{options:[...publicQuestion.publicPayload.options].reverse()}}}],
});
deny("do not accept someone else's account",{
 events:[{...base.events[0],user_id:"a9120000-0000-4000-8000-000000000009"}],
});
deny("do not accept a node from another catalogue release",{
 versions:[{...base.versions[0],knowledge_node_id:"e9120000-0000-4000-8000-000000000009"}],
});
deny("do not accept a forged event hash",{
 events:[{...base.events[0],event_digest:"sha256:"+"0".repeat(64)}],
});
deny("do not accept an event before issuance",{
 attempts:[{...base.attempts[0],created_at:"2026-10-17T21:00:01.000Z"}],
});
deny("do not accept missing domain mapping",{
 themes:[],
});
deny("do not score unknown mission step role",{
 steps:[{id:step,role:"discovery"}],
});
deny("do not accept duplicate attempt",{
 events:[base.events[0],base.events[0]],
 attempts:[base.attempts[0],base.attempts[0]],
 presentations:[base.presentations[0],base.presentations[0]],
});

const canonical=[{id:attempt,mission_run_id:run,mission_step_id:step,v411_presentation_id:presentation}];
test("issued run has complete V4 event coverage",()=>{
 assert.doesNotThrow(()=>assertCompleteShadowRunCoverageV412([attempt],[run],canonical));
});
test("legacy V0 fallback prevents incomplete V4 replay",()=>{
 const legacy=[{...canonical[0],v411_presentation_id:null}];
 assert.throws(()=>assertCompleteShadowRunCoverageV412([attempt],[run],legacy),
   /V4.12 incomplete evidence: a legacy response/);
});
test("unattested additional answer prevents incomplete V4 replay",()=>{
 const legacy=[...canonical,{...canonical[0],id:"d9120000-0000-4000-8000-000000000009",v411_presentation_id:null}];
 assert.throws(()=>assertCompleteShadowRunCoverageV412([attempt],[run],legacy),
   /V4.12 incomplete evidence: a legacy response/);
});
test("orphan V4 event prevents projection",()=>{
 assert.throws(()=>assertCompleteShadowRunCoverageV412([attempt],[run],[]),
   /V4.12 incomplete evidence: event without matching canonical answer/);
});
test("shadow coverage refuses duplicated event identifiers",()=>{
 assert.throws(()=>assertCompleteShadowRunCoverageV412([attempt,attempt],[run],canonical),
   /V4.12 incomplete evidence: invalid bounded cohort/);
});

test("V4.13 explicit 600-event proof replay cap refuses the 601st",()=>{
 const oversized={
   ...base,
   events:Array.from({length:601},()=>base.events[0]),
   attempts:Array.from({length:601},()=>base.attempts[0]),
   presentations:Array.from({length:601},()=>base.presentations[0]),
 };
 assert.throws(()=>calculateVerifiedShadowV412(oversized),
   /V4.12 proof mismatch: invalid cohort size/);
});

console.log("PASS V4.12: "+passed+" shadow projection tests, zero official writes");
