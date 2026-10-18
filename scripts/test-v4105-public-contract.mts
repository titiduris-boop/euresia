import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { publicContractV4105, publicContractPreviewEligibleV4105 } from "../lib/learning/v4105-public-contract.ts";

const scope = {
  missionRunId: "a4000000-0000-4000-8000-000000000001",
  missionStepId: "b4000000-0000-4000-8000-000000000001",
  releaseId: "catalogue-v3-2026",
};
const qcm = {
  id: "c4000000-0000-4000-8000-000000000001",
  interactionType: "qcm",
  prompt: "Quel choix est correct ?",
  publicPayload: { options: [
    {id:"a",label:"Premier"}, {id:"b",label:"Deuxième"}, {id:"c",label:"Troisième"},
  ] },
  baseDifficulty: 2,
};
const preview = publicContractV4105({...scope,question:qcm});
assert.deepEqual(publicContractV4105({...scope,question:qcm}), preview, "identical public questions must be deterministic");
assert.match(preview.publicContentDigest, /^sha256:[0-9a-f]{64}$/);
assert.equal(preview.digestAlgorithm, "sha256-node-json-v1");
assert.equal(preview.persisted, false);
assert.equal(preview.browserDisplayAttested, false);
assert.equal(preview.historicalDeltaAttested, false);
assert.equal(preview.scoringEnabled, false);
assert.equal(JSON.stringify(preview).includes("Quel choix"), false, "public preview response must only expose a digest");
assert.notEqual(publicContractV4105({...scope,question:{...qcm,publicPayload:{options:[...qcm.publicPayload.options].reverse()}}}).publicContentDigest,preview.publicContentDigest,"display order matters");
assert.notEqual(publicContractV4105({...scope,question:{...qcm,publicPayload:{options:[{id:"a",label:"Edited"},...qcm.publicPayload.options.slice(1)]}}}).publicContentDigest,preview.publicContentDigest,"option label matters");
assert.notEqual(publicContractV4105({...scope,releaseId:"other-release",question:qcm}).publicContentDigest,preview.publicContentDigest,"catalogue version matters");
assert.notEqual(publicContractV4105({...scope,missionStepId:"b4000000-0000-4000-8000-000000000002",question:qcm}).publicContentDigest,preview.publicContentDigest,"step matters");
assert.notEqual(publicContractV4105({...scope,question:{...qcm,baseDifficulty:3}}).publicContentDigest,preview.publicContentDigest,"difficulty matters");
assert.throws(()=>publicContractV4105({...scope,question:{...qcm,publicPayload:{options:[{id:"a",label:"one"},{id:"a",label:"two"}]}}}),/duplicate/);
assert.throws(()=>publicContractV4105({...scope,question:{...qcm,publicPayload:{options:[]}}}),/options/);
assert.throws(()=>publicContractV4105({...scope,question:{...qcm,interactionType:"other"}}),/unsupported/);
assert.throws(()=>publicContractV4105({...scope,missionRunId:"fake-run",question:qcm}),/invalid/);
assert.throws(()=>publicContractV4105({...scope,question:{...qcm,baseDifficulty:100}}),/invalid/);
const answer = {id:qcm.id,interactionType:qcm.interactionType,prompt:qcm.prompt,publicPayload:qcm.publicPayload,baseDifficulty:qcm.baseDifficulty,
  solution_payload:{correctOption:"a"},explanation:"private",userId:"secret"};
const previewWithoutPrivate=publicContractV4105({...scope,question:answer});
assert.deepEqual(previewWithoutPrivate,preview,"private fields must be ignored");
const normal = {optIn:true,setting:"1",vercelEnvironment:"preview",nodeEnvironment:"production",hasAdminMembership:true,hasMissionContext:true,versioningActive:true};
assert.equal(publicContractPreviewEligibleV4105(normal),true);
for(const changed of [{optIn:"true"},{optIn:false},{setting:"0"},{vercelEnvironment:"production"},
  {vercelEnvironment:undefined},{vercelEnvironment:undefined,nodeEnvironment:"production"},{hasAdminMembership:false},{hasMissionContext:false},{versioningActive:false}]) {
  assert.equal(publicContractPreviewEligibleV4105({...normal,...changed}),false,JSON.stringify(changed));
}
assert.equal(publicContractPreviewEligibleV4105({...normal,vercelEnvironment:undefined,nodeEnvironment:"development"}),true);
const questions = readFileSync("app/api/mission-runs/questions/route.ts","utf8");
const attempts = readFileSync("app/api/attempts/route.ts","utf8");
for(const [name,source] of [["questions",questions],["attempts",attempts]] as const) {
  assert.match(source,/publicContractPreviewEligibleV4105/,name+" preview opt-in missing");
  assert.match(source,/admin_members_v1/,name+" server role lookup missing");
  assert.match(source,/publicContractV4105/,name+" preview contract missing");
  assert.match(source,/V4105_READ_ONLY_PREVIEW/,name+" disabled-by-default flag missing");
}
assert.match(questions,/eq\("user_id", user\.id\)/,"question source must authorize owner");
assert.match(attempts,/eq\(\s*"user_id",\s*user\.id/);
assert.match(attempts,/rebuildKnowledgeRatingV0|rebuildKnowledgeStateV0/,"official scoring must remain in place");
assert.doesNotMatch(questions,/\.(?:insert|update|upsert|delete|rpc)\s*\(/,"question preview cannot write");
console.log("PASS V4.10.5 public contract: deterministic versioned digest, roles/flag deny-by-default, no mutation");
