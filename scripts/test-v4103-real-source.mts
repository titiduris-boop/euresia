import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {inspectRealMissionEvidenceV4103, type RealRunV4103, type RealStepV4103,
  type RealAttemptV4103, type RealQuestionVersionV4103} from "../lib/admin/scoring-v4103-real-source.ts";

const runs: RealRunV4103[] = [{id:"run-1",userId:"player-1",missionId:"mission-1",contentReleaseId:"release-1"}];
const steps: RealStepV4103[] = [
  {id:"step-1",missionId:"mission-1",interactionId:"q-1",position:2},
  {id:"step-2",missionId:"mission-1",interactionId:"q-2",position:3},
  {id:"step-3",missionId:"mission-1",interactionId:"q-3",position:4},
];
const attempts: RealAttemptV4103[] = [
  {id:"answer-1",userId:"player-1",missionRunId:"run-1",missionStepId:"step-1",interactionId:"q-1",
   knowledgeNodeId:"node-1",interactionType:"qcm",interactionDifficulty:2,contentReleaseId:"release-1",presentationId:null},
  {id:"answer-2",userId:"player-1",missionRunId:"run-1",missionStepId:"step-2",interactionId:"q-2",
   knowledgeNodeId:"node-2",interactionType:"short_answer",interactionDifficulty:2,contentReleaseId:"release-1",presentationId:null},
  {id:"answer-3",userId:"player-1",missionRunId:"run-1",missionStepId:"step-3",interactionId:"q-3",
   knowledgeNodeId:"node-3",interactionType:"true_false",interactionDifficulty:1,contentReleaseId:"release-1",presentationId:null},
];
const versions: RealQuestionVersionV4103[] = attempts.map(a=>({
  releaseId:"release-1",interactionId:a.interactionId,knowledgeNodeId:a.knowledgeNodeId,
  interactionType:a.interactionType,baseDifficulty:a.interactionDifficulty,
  publicPayload:a.interactionType==="qcm"?{options:[
    {id:"a",label:"Option A"},{id:"b",label:"Option B"},{id:"c",label:"Option C"}]}:{},
}));
const full=inspectRealMissionEvidenceV4103(runs,attempts,steps,versions);
assert.equal(full.examinedMissions,1);
assert.equal(full.recordedAnswers,3);
assert.equal(full.pinnedVersionAnswers,3);
assert.equal(full.verifiedMetadataAnswers,3);
assert.equal(full.qcmWithValidatedVersionOptions,1);
assert.equal(full.completeMetadataMissions,1);
assert.equal(full.canClaimHistoricalV4Delta,false);
assert.equal(full.canEnableV4PlayerScoring,false);
assert.equal(full.exactDisplayedOptionsAttested,false);
assert.equal(full.historicallyAttestedPresentations,0);
const present=inspectRealMissionEvidenceV4103(runs,[{...attempts[0],presentationId:"present-1"},...attempts.slice(1)],steps,versions);
assert.equal(present.presentationReferences,1);
assert.equal(present.historicallyAttestedPresentations,0,"a referenced presentation is not an attested rendering");
assert.equal(inspectRealMissionEvidenceV4103(runs,[{...attempts[0],contentReleaseId:null},...attempts.slice(1)],steps,versions).issues.missingOrWrongRelease,1);
assert.equal(inspectRealMissionEvidenceV4103(runs,attempts,steps,versions.slice(1)).issues.missingOrMismatchedVersion,1);
assert.equal(inspectRealMissionEvidenceV4103(runs,attempts,steps,[{...versions[0],baseDifficulty:5},...versions.slice(1)]).issues.missingOrMismatchedVersion,1);
assert.equal(inspectRealMissionEvidenceV4103(runs,attempts,steps,[versions[0],versions[0],...versions.slice(1)]).issues.missingOrMismatchedVersion,1);
assert.equal(inspectRealMissionEvidenceV4103(runs,[{...attempts[0],userId:"stranger"},...attempts.slice(1)],steps,versions).issues.ownerOrDuplicateConflicts,1);
assert.ok(inspectRealMissionEvidenceV4103(runs,[attempts[0],attempts[0],attempts[2]],steps,versions).issues.ownerOrDuplicateConflicts>0);
assert.ok(inspectRealMissionEvidenceV4103(runs,[{...attempts[0],missionStepId:"unknown"},...attempts.slice(1)],steps,versions).issues.missingOrUnexpectedSteps>0);
assert.equal(inspectRealMissionEvidenceV4103(runs,attempts,steps,[{...versions[0],publicPayload:{options:[{id:"a",label:"A"},{id:"a",label:"B"},{id:"c",label:"C"}]}},...versions.slice(1)]).issues.qcmOptionMetadataMissing,1);
assert.equal(inspectRealMissionEvidenceV4103([],[],[],[]).canEnableV4PlayerScoring,false);
assert.throws(()=>inspectRealMissionEvidenceV4103([...runs,...runs],attempts,steps,versions),/Incomplete mission inventory/);
assert.throws(()=>inspectRealMissionEvidenceV4103(runs,[{...attempts[0],missionRunId:"unknown"}],steps,versions),/Unscoped answer/);
const loader=readFileSync("lib/admin/scoring-v4103-real-source-loader.ts","utf8");
const page=readFileSync("app/admin/v4-lab/real-source/page.tsx","utf8");
assert.ok(loader.indexOf("await requireAdminV1()") < loader.indexOf("createAdminClient()") &&
  loader.includes("await requireAdminV1()"),"admin authorization must precede service role");
assert.doesNotMatch(loader+page,/\.(?:insert|upsert|update|delete|rpc)\s*\(/,"audit must be read-only");
assert.doesNotMatch(loader+page,/answer_payload|solution_payload|auth\.admin|NEXT_PUBLIC_.*SECRET/i,"no answer/secrets fetching");
assert.match(page,/aucune attestation de présentation/i);
console.log("PASS V4.10.3 real-source audit: immutable version matching, strict options, owner/step checks, no player writes, no attestation");
