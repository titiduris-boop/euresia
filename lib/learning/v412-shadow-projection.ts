/**
 * V4.12: pure, deterministic projection of NEW immutable V4.11 events.
 * Historical attempts are never inferred or backfilled. Read-only.
 * The server-issued receipt is not a proof that a human saw the question.
 */
import {createHash} from "node:crypto";
import {V413_MAX_SHADOW_EVENTS,V413_MAX_CANONICAL_ANSWERS} from "./v413-bounded-shadow-read.ts";
import {publicQuestionProofV4107} from "./v4107-public-proof.ts";
import {calculateKnowledgeRatingV4Candidate4Stability} from "./knowledge-rating-v4-candidate-4-stability.ts";
import type {Candidate4Attempt} from "./knowledge-rating-v4-candidate-4.ts";
import type {V4105PublicQuestion} from "./v4105-public-contract.ts";

export type ShadowEventV412={
 attempt_id:string; presentation_id:string; user_id:string;
 event_digest:string; observed_at:string;
};
export type ShadowAttemptV412={
 id:string; user_id:string; mission_run_id:string|null; mission_step_id:string|null;
 interaction_id:string; knowledge_node_id:string; content_release_id:string|null;
 v411_presentation_id:string|null; interaction_type:string; interaction_difficulty:number;
 is_correct:boolean; hint_used:boolean; attempt_number:number; created_at:string;
};
export type ShadowPresentationV412={
 id:string; user_id:string; mission_run_id:string; mission_step_id:string;
 interaction_id:string; release_id:string; public_question:V4105PublicQuestion;
 public_content_digest:string; proof_version:string; issued_at:string;
};
export type ShadowNodeV412={id:string;chapter_id:string;importance:number};
export type ShadowChapterV412={id:string;theme_id:string};
export type ShadowThemeV412={id:string;domain_id:string};
export type ShadowMissionStepV412={id:string;role:string};
export type ShadowQuestionVersionV412={
 release_id:string;interaction_id:string;knowledge_node_id:string;
};
export type ShadowProjectionInputV412={
 actorId:string;
 events: readonly ShadowEventV412[];
 attempts: readonly ShadowAttemptV412[];
 presentations: readonly ShadowPresentationV412[];
 nodes: readonly ShadowNodeV412[];
 chapters: readonly ShadowChapterV412[];
 themes: readonly ShadowThemeV412[];
 steps: readonly ShadowMissionStepV412[];
 versions: readonly ShadowQuestionVersionV412[];
};

/**
 * Once a mission has issued V4.11 receipts, every answer to that mission
 * must have a corresponding immutable shadow event to qualify for V4 scoring.
 * Legacy V0.1 submissions remain valid but MUST block the V4 projection.
 */
export function assertCompleteShadowRunCoverageV412(
  eventIds:readonly string[],
  issuedRunIds:readonly string[],
  allAnswersInIssuedRuns:readonly Readonly<{
    id:string; mission_run_id:string|null; mission_step_id:string|null;
    v411_presentation_id:string|null;
  }>[],
):void {
  const runs=new Set(issuedRunIds);
  const eventSet=new Set(eventIds);
  if(runs.size!==issuedRunIds.length || eventSet.size!==eventIds.length ||
     allAnswersInIssuedRuns.length>V413_MAX_CANONICAL_ANSWERS || eventIds.length>V413_MAX_SHADOW_EVENTS)
    throw new Error("V4.12 incomplete evidence: invalid bounded cohort");
  const seen=new Set<string>();
  for(const a of allAnswersInIssuedRuns){
    if(!a.id || seen.has(a.id) || !a.mission_run_id || !runs.has(a.mission_run_id) ||
       !a.mission_step_id)
      throw new Error("V4.12 incomplete evidence: foreign or duplicated attempt");
    seen.add(a.id);
    if(!a.v411_presentation_id || !eventSet.has(a.id))
      throw new Error("V4.12 incomplete evidence: a legacy response has no V4 receipt");
  }
  if([...eventSet].some(id=>!seen.has(id)))
    throw new Error("V4.12 incomplete evidence: event without matching canonical answer");
}

const fail=(reason:string):never=>{throw new Error("V4.12 proof mismatch: "+reason)};
const strictMap=<T>(rows:readonly T[],key:(value:T)=>string)=>{
 const m=new Map<string,T>();
 for(const row of rows){const id=key(row);if(!id||m.has(id))fail("duplicate or missing identity");m.set(id,row)}
 return m;
};
const safeDifficulty=(value:number):1|2|3|4|5=>{
 const n=Number(value); if(!Number.isInteger(n)||n<1||n>5)fail("invalid difficulty");
 return n as 1|2|3|4|5;
};
const contextFor=(role:string):Candidate4Attempt["context"]=>{
 switch(role){
  case "comprehension":return "lesson";
  case "reactivation":return "review";
  case "challenge":return "deep_test";
  default:return fail("unknown mission scoring context");
 }
};
const validTime=(s:string)=>typeof s==="string"&&Number.isFinite(Date.parse(s));
const digest=(s:string)=>"sha256:"+createHash("sha256").update(s,"utf8").digest("hex");

export function calculateVerifiedShadowV412(input:ShadowProjectionInputV412){
 const {actorId,events,attempts,presentations,nodes,chapters,themes,steps,versions}=input;
 if(!actorId||events.length>V413_MAX_SHADOW_EVENTS||events.length!==attempts.length||events.length!==presentations.length)
  fail("invalid cohort size");
 const aMap=strictMap(attempts,a=>a.id);
 const pMap=strictMap(presentations,p=>p.id);
 const nMap=strictMap(nodes,n=>n.id);
 const cMap=strictMap(chapters,c=>c.id);
 const tMap=strictMap(themes,t=>t.id);
 const sMap=strictMap(steps,s=>s.id);
 const vMap=strictMap(versions,v=>JSON.stringify([v.release_id,v.interaction_id]));
 const prepared:Candidate4Attempt[]=[];
 const seenEvents=new Set<string>();
 const seenPresentations=new Set<string>();
 for(const e of events){
  if(seenEvents.has(e.attempt_id)||seenPresentations.has(e.presentation_id))fail("duplicate evidence");
  seenEvents.add(e.attempt_id);seenPresentations.add(e.presentation_id);
  const a=aMap.get(e.attempt_id), p=pMap.get(e.presentation_id);
  if(a===undefined||p===undefined)throw new Error("V4.12 proof mismatch: unknown evidence pair");
  if(e.user_id!==actorId||a.user_id!==actorId||p.user_id!==actorId ||
     a.v411_presentation_id!==p.id||a.mission_run_id!==p.mission_run_id||
     a.mission_step_id!==p.mission_step_id||a.interaction_id!==p.interaction_id||
     a.content_release_id!==p.release_id||p.proof_version!=="v4107-utf8-length-v1")
    fail("owner/run/step/release inconsistency");
  if(!validTime(a.created_at)||!validTime(p.issued_at)||!validTime(e.observed_at)||
     Date.parse(p.issued_at)>Date.parse(a.created_at)+1000||
     Date.parse(e.observed_at)+1000<Date.parse(a.created_at))
    fail("inconsistent event chronology");
  const proof=publicQuestionProofV4107({
    missionRunId:p.mission_run_id,missionStepId:p.mission_step_id,
    releaseId:p.release_id,question:p.public_question,
  });
  if(proof.publicContentDigest!==p.public_content_digest)fail("public digest mismatch");
  const expectedEventDigest=digest(
    a.id+":"+actorId+":"+p.public_content_digest+":"+String(a.is_correct)+":"+String(a.attempt_number)
  );
  if(e.event_digest!==expectedEventDigest)fail("event digest mismatch");
  const version=vMap.get(JSON.stringify([p.release_id,p.interaction_id]));
  if(!version||version.knowledge_node_id!==a.knowledge_node_id)
    fail("versioned knowledge node mismatch");
  const node=nMap.get(a.knowledge_node_id);
  const chapter=node&&cMap.get(node.chapter_id);
  const theme=chapter&&tMap.get(chapter.theme_id);
  const step=sMap.get(p.mission_step_id);
  if(node===undefined||chapter===undefined||theme===undefined||step===undefined)
    throw new Error("V4.12 proof mismatch: missing domain or mission context");
  const fmt=p.public_question.interactionType;
  if(fmt!==a.interaction_type||!["qcm","true_false","short_answer"].includes(fmt))
    fail("format mismatch");
  if(Number(p.public_question.baseDifficulty)!==Number(a.interaction_difficulty))
    fail("difficulty mismatch");
  const options=p.public_question.publicPayload?.options;
  const optionCount=fmt==="qcm"&&Array.isArray(options)?options.length:undefined;
  prepared.push({
    attemptId:a.id,contentReleaseId:p.release_id,
    domainId:theme.domain_id,knowledgeNodeId:node.id,
    interactionId:p.interaction_id,sessionId:p.mission_run_id,
    answeredAt:a.created_at,
    difficulty:safeDifficulty(Number(p.public_question.baseDifficulty)),
    importance:safeDifficulty(Number(node.importance)),
    format:fmt as Candidate4Attempt["format"],context:contextFor(step.role),
    isCorrect:a.is_correct,optionCount,hintUsed:a.hint_used,attemptNumber:a.attempt_number,
  });
 }
 if(aMap.size!==seenEvents.size||pMap.size!==seenPresentations.size)fail("orphan evidence");
 const result=calculateKnowledgeRatingV4Candidate4Stability(prepared);
 return {
  kind:"experimental-candidate4-stability" as const,
  paramsVersion:result.paramsVersion,
  eventsValidated:prepared.length,
  eventsScored:result.trace.filter(t=>t.status==="scored").length,
  eventsIgnored:result.trace.filter(t=>t.status!=="scored").length,
  correctAnswers:prepared.filter(a=>a.isCorrect).length,
  global:result.global,domains:result.domains,
  officialScoringChanged:false as const,
  evidenceScope:"Server-issued immutable mission questions, not a human display attestation or calibrated holdout" as const,
 };
}
