import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  canonicalPublicQuestionV4107, publicQuestionProofV4107, type V4107PublicQuestionInput
} from "../lib/learning/v4107-public-proof.ts";

const scope = {
  missionRunId: "B8000000-0000-4000-8000-000000000001",
  missionStepId: "C8000000-0000-4000-8000-000000000001",
  releaseId: "lab-v4107-canon-\u00e9t\u00e9",
};
const question = {
  id: "D8000000-0000-4000-8000-000000000001",
  interactionType: "qcm",
  prompt: "\u00c9nergie & oc\u00e9ans : o\u00f9 ?",
  publicPayload: {options: [
    {id: "b", label: "Deuxi\u00e8me \u2600\ufe0f"},
    {id: "a", label: "Premi\u00e8re"},
  ]},
  baseDifficulty: 2,
};
const base = { ...scope, question };
const proof = publicQuestionProofV4107(base);
console.log("V4.10.7 golden SQL/Node SHA256", proof.publicContentDigest);
const sqlFixture = readFileSync("sql/v4107_local_canonical_proof_qa.sql", "utf8");
assert.ok(sqlFixture.includes(proof.publicContentDigest), "PostgreSQL golden vector must equal Node digest");
assert.deepEqual(publicQuestionProofV4107(base), publicQuestionProofV4107(base));
assert.match(proof.publicContentDigest,/^sha256:[0-9a-f]{64}$/);
assert.equal(proof.browserDisplayAttested,false);
assert.equal(proof.scoringEnabled,false);
assert.equal(proof.historicalDeltaAttested,false);
assert.match(canonicalPublicQuestionV4107(base),/EURESIA-V4107-PUBLIC-QUESTION-V1/);
const different = (value: V4107PublicQuestionInput) =>
  assert.notEqual(publicQuestionProofV4107(value).publicContentDigest,proof.publicContentDigest);
different({...base, question:{...question,publicPayload:{options:[...question.publicPayload.options].reverse()}}});
different({...base,question:{...question,prompt:"Energie & oceans : ou ?"}});
different({...base,question:{...question,baseDifficulty:3}});
different({...base,releaseId:"lab-v4107-other"});
different({...base,missionStepId:"c8000000-0000-4000-8000-000000000002"});
different({...base,question:{...question,publicPayload:{options:[{id:"b",label:"Changed"},question.publicPayload.options[1]]}}});
const privateQuestion={...question,userId:"secret",solution_payload:{correct:"b"}};
assert.deepEqual(publicQuestionProofV4107({...scope,question:privateQuestion}),proof);
assert.deepEqual(publicQuestionProofV4107({...base,missionRunId:scope.missionRunId.toLowerCase(),
  missionStepId:scope.missionStepId.toLowerCase(),question:{...question,id:question.id.toLowerCase()}}),proof);
assert.throws(()=>publicQuestionProofV4107({...base,question:{...question,prompt:"Broken \ud800 unicode"}}),/Unicode/);
assert.throws(()=>publicQuestionProofV4107({...base,question:{...question,prompt:"Bad \u0000 nul"}}),/invalid/);
assert.throws(()=>publicQuestionProofV4107({...base,question:{...question,publicPayload:{options:[{id:"b",label:"dup"},{id:"b",label:"dup"}]}}}),/duplicate/);
assert.throws(()=>publicQuestionProofV4107({...base,question:{...question,publicPayload:{options:[]}}}),/invalid/);
assert.throws(()=>publicQuestionProofV4107({...base,question:{...question,interactionType:"unknown"}}),/type/);
assert.throws(()=>publicQuestionProofV4107({...base,question:{...question,baseDifficulty:0}}),/difficulty/);
assert.throws(()=>publicQuestionProofV4107({...base,missionRunId:"invalid"}),/run/);
assert.ok(Buffer.byteLength("\u00c9","utf8")===2);
const questionsRoute = readFileSync("app/api/mission-runs/questions/route.ts", "utf8");
const attemptsRoute = readFileSync("app/api/attempts/route.ts", "utf8");
for (const route of [questionsRoute, attemptsRoute]) {
  assert.match(route, /v4105Authorized/);
  assert.match(route, /publicQuestionProofV4107/);
  assert.match(route, /v4107CanonicalProof/);
  assert.match(route, /V4105_READ_ONLY_PREVIEW/);
}
console.log("PASS V4.10.7 Node canonicalization: UTF8 frames, QCM display order, model flags and input invariants");
