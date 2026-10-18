import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  prepareAuthenticatedPresentationV4108,
  prepareAuthenticatedAnswerV4108,
  type ServerProofFactoryV4108,
} from "../lib/learning/v4108-authenticated-shadow-gate.ts";

const actor = {
  userId: "a8000000-0000-4000-8000-000000000001",
  authenticated: true,
  authority: "server-verified-supabase-auth" as const,
};
const outsider = {
  userId: "a8000000-0000-4000-8000-000000000002",
  authenticated: true,
  authority: "server-verified-supabase-auth" as const,
};
const environment = {
  serverFlag: "1", vercelEnvironment: "preview", nodeEnvironment: "production",
  serverResolvedRole: "admin" as const, versionedContentEnabled: true,
};
const run = {
  runId: "b8000000-0000-4000-8000-000000000001",
  ownerId: actor.userId,
  status: "in_progress" as const,
  releaseId: "catalog-v3-test",
  expectedStepIds: ["c8000000-0000-4000-8000-000000000001", "c8000000-0000-4000-8000-000000000002"],
  answeredStepCount: 0,
};
const step = {
  stepId: run.expectedStepIds[0],
  interactionId: "d8000000-0000-4000-8000-000000000001",
  releaseId: run.releaseId,
  publicQuestion: {
    id: "d8000000-0000-4000-8000-000000000001",
    interactionType: "qcm", prompt: "Question test sur les oceans ?",
    publicPayload: {options: [{id: "b", label: "Option 2"}, {id: "a", label: "Option 1"}]},
    baseDifficulty: 2,
  },
};
const proofFactory: ServerProofFactoryV4108 = (input) => {
  // Test double only: the real adapter MUST import publicQuestionProofV4107.
  const digest = createHash("sha256").update(JSON.stringify(input)).digest("hex");
  return {
    version: "v4107-utf8-length-v1",
    digestAlgorithm: "sha256-utf8-framed-v1",
    publicContentDigest: "sha256:" + digest,
    browserDisplayAttested: false,
    historicalDeltaAttested: false,
    scoringEnabled: false,
  };
};
const issueReq = {runId: run.runId, stepId: step.stepId, optIn: true};
const context = {actor,environment,run,step,requestBody:issueReq,existingPresentation:null,proofFactory};
const canonical = JSON.stringify({run,step,actor,environment});
let checks=0;
function check(test: () => unknown, expected: RegExp = /preview unavailable/) {
  assert.throws(test, expected);checks++;
}

const first = prepareAuthenticatedPresentationV4108(context);
assert.equal(first.operation,"issue");
assert.match(first.presentationId,/^[0-9a-f-]{36}$/);
assert.equal(first.ownerId,actor.userId);
assert.equal(first.databaseWritePerformed,false);
assert.equal(first.browserDisplayAttested,false);
assert.equal(first.scoringEnabled,false);
checks++;

const stored = {
  presentationId:first.presentationId,ownerId:actor.userId,runId:run.runId,
  stepId:step.stepId,releaseId:run.releaseId,interactionId:step.interactionId,
  publicContentDigest:first.publicContentDigest,
};
const retryIssue = prepareAuthenticatedPresentationV4108({...context,existingPresentation:stored});
assert.equal(retryIssue.operation,"reuse");
assert.equal(retryIssue.presentationId,first.presentationId);
checks++;
check(()=>prepareAuthenticatedPresentationV4108({...context,actor:outsider}));
check(()=>prepareAuthenticatedPresentationV4108({...context,actor:{...actor,authenticated:false}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,actor:{...actor,authority:"request-body" as never}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,environment:{...environment,serverFlag:undefined}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,environment:{...environment,vercelEnvironment:"production"}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,environment:{...environment,vercelEnvironment:undefined,nodeEnvironment:"production"}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,environment:{...environment,serverResolvedRole:null}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,environment:{...environment,versionedContentEnabled:false}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,requestBody:{...issueReq,userId:actor.userId}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,requestBody:{...issueReq,role:"owner"}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,requestBody:{...issueReq,optIn:"true"}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,requestBody:{...issueReq,runId:outsider.userId}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,requestBody:[]}));
check(()=>prepareAuthenticatedPresentationV4108({...context,run:{...run,answeredStepCount:1}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,step:{...step,releaseId:"other-release"}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,step:{...step,interactionId:outsider.userId}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,existingPresentation:{...stored,ownerId:outsider.userId}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,existingPresentation:{...stored,publicContentDigest:"sha256:"+"f".repeat(64)}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,run:{...run,status:"completed"}}));
check(()=>prepareAuthenticatedPresentationV4108({...context,proofFactory:()=>({...proofFactory({missionRunId:run.runId,missionStepId:step.stepId,releaseId:run.releaseId,question:step.publicQuestion}),scoringEnabled:true as never})}));

const answerRequest = {...issueReq,presentationId:stored.presentationId};
const payloadDigest = "sha256:" + "e".repeat(64);
const answerContext = {
  actor,environment,run,step,requestBody:answerRequest,
  persistedPresentation:stored,existingAttempt:null,
  serverValidatedAnswerDigest:payloadDigest,proofFactory,
};
const plannedAnswer = prepareAuthenticatedAnswerV4108(answerContext);
assert.equal(plannedAnswer.operation,"submit");
assert.equal(plannedAnswer.requiredAtomicLabProcedure,"submit_linked_answer_v4106");
assert.equal(plannedAnswer.databaseWritePerformed,false);
assert.equal(plannedAnswer.historicalDeltaAttested,false);
assert.equal(plannedAnswer.scoringEnabled,false);
checks++;
const persistedAttempt = {
  attemptId:plannedAnswer.attemptId,
  presentationId:stored.presentationId,
  ownerId:actor.userId,runId:run.runId,stepId:step.stepId,payloadDigest,
};
const answerRetry=prepareAuthenticatedAnswerV4108({...answerContext,existingAttempt:persistedAttempt,run:{...run,status:"completed",answeredStepCount:2}});
assert.equal(answerRetry.operation,"reuse");
assert.equal(answerRetry.attemptId,plannedAnswer.attemptId);
checks++;
check(()=>prepareAuthenticatedAnswerV4108({...answerContext,actor:outsider}));
check(()=>prepareAuthenticatedAnswerV4108({...answerContext,requestBody:{...answerRequest,ownerId:actor.userId}}));
check(()=>prepareAuthenticatedAnswerV4108({...answerContext,requestBody:{...answerRequest,publicContentDigest:stored.publicContentDigest}}));
check(()=>prepareAuthenticatedAnswerV4108({...answerContext,requestBody:{...answerRequest,presentationId:outsider.userId}}));
check(()=>prepareAuthenticatedAnswerV4108({...answerContext,persistedPresentation:{...stored,releaseId:"different"}}));
check(()=>prepareAuthenticatedAnswerV4108({...answerContext,serverValidatedAnswerDigest:"not-sha"}));
check(()=>prepareAuthenticatedAnswerV4108({...answerContext,existingAttempt:{...persistedAttempt,payloadDigest:"sha256:"+"a".repeat(64)}}));
check(()=>prepareAuthenticatedAnswerV4108({...answerContext,run:{...run,status:"cancelled"}}));
check(()=>prepareAuthenticatedAnswerV4108({...answerContext,run:{...run,answeredStepCount:2}}));

assert.equal(JSON.stringify({run,step,actor,environment}),canonical,"all plans must preserve trusted state");
console.log(`PASS V4.10.8: ${checks} local safety assertions, owner/session/release binding, replay, no writes, V0.1 unchanged`);
console.log("NOTE: Pure planning tests only; not a PostgreSQL concurrency test or production endpoint integration.");
