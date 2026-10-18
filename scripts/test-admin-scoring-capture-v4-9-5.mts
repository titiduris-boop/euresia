import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {assessCaptureTraceV495,captureKeyV495} from "../lib/admin/scoring-snapshot-protocol-v4-9-5.ts";
import {SNAPSHOT_SCENARIOS_V495} from "../lib/admin/scoring-snapshot-fixtures-v4-9-5.ts";

const cases = Object.fromEntries(SNAPSHOT_SCENARIOS_V495.map(s=>[s.id,s]));
const assess = (key:string) => assessCaptureTraceV495(cases[key].trace);
assert.equal(SNAPSHOT_SCENARIOS_V495.length,11,"fixture coverage should remain explicit");
const good=assess("happy");
assert.equal(good.status,"candidate_for_atomic_verification");
assert.equal(good.distinctAnswers,3);
assert.equal(good.syntheticExampleDelta,22,"synthetic demonstration only");
assert.equal(good.historicalDelta,null,"never attest a historical delta with a pure function");
assert.equal(good.historicallyAttested,false);
const retry=assess("retry");
assert.deepEqual(retry,good,"identical transport retry must not multiply evidence");
for(const name of ["overlap","missing-version","cross-run","late-before","configuration","duplicate-conflict","coverage"]){
  const result=assess(name);
  assert.equal(result.status,"blocked",name);
  assert.ok(result.issues.length>0,name+" must explain the cause");
  assert.equal(result.syntheticExampleDelta,null,name+" must not have delta");
  assert.equal(result.historicalDelta,null,name+" must never manufacture historical delta");
}
assert.equal(assess("pending").status,"incomplete");
assert.equal(assess("pending").syntheticExampleDelta,null);
assert.equal(assess("untrusted").status,"candidate_for_atomic_verification","structural shape can pass");
assert.equal(assess("untrusted").syntheticExampleDelta,null,"unverified external payload MUST NOT get a delta");
for(const scenario of SNAPSHOT_SCENARIOS_V495){
  const a=assessCaptureTraceV495(scenario.trace),b=assessCaptureTraceV495(scenario.trace);
  assert.deepEqual(a,b,"pure deterministic replay: "+scenario.id);
  assert.equal(a.historicallyAttested,false,"never attest: "+scenario.id);
}
const src=cases.happy.trace;
const snapshot=src.before;
const savedAfter=src.after;
assert.ok(snapshot);
assert.ok(savedAfter);
assert.notEqual(captureKeyV495(snapshot),captureKeyV495({...snapshot,boundary:"after_last_authoritative_answer"}));
assert.equal(assessCaptureTraceV495({...src,attempts:[...src.attempts].reverse()}).syntheticExampleDelta,22,"input order irrelevant");
const first=src.attempts[0];
assert.equal(assessCaptureTraceV495({...src,attempts:[...src.attempts,{...first,id:"new-id"}]}).status,"blocked","second canonical answer for step denied");
assert.equal(assessCaptureTraceV495({...src,ledger:src.ledger.slice(0,2)}).status,"blocked","ledger must contain every canonical attempt");
assert.equal(assessCaptureTraceV495({...src,after:{...savedAfter,globalRating:1001}}).status,"blocked","out-of-range score denied");
assert.equal(assessCaptureTraceV495({...src,after:{...savedAfter,confidenceIndex:1.5}}).status,"blocked","out-of-range confidence denied");
assert.equal(assessCaptureTraceV495({...src,before:{...snapshot,userId:"other-user"}}).status,"blocked","cross-account denied");
assert.equal(assessCaptureTraceV495({...src,missionStatus:"in_progress"}).status,"blocked","partial run denied");
const page=readFileSync("app/admin/v4-lab/capture/page.tsx","utf8");
assert.match(page,/await requireAdminV1\(\)/,"admin server guard required");
assert.doesNotMatch(page,/force-dynamic/,"incompatible with cacheComponents");
assert.doesNotMatch(page,/createAdminClient|\.insert\s*\(|\.upsert\s*\(|\.update\s*\(|\.delete\s*\(|\.rpc\s*\(/,"standalone dry-run page must have no DB access or mutations");
assert.match(page,/historicalDelta/);
console.log("PASS V4.9.5: 11 dry-run scenarios; retry idempotence; concurrent events, versions, boundaries, ownership and coverage blocked; admin guard; no DB transport; no attested historical delta.");
