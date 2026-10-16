import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {inspectSandboxEnvelopeV496,type SandboxEnvelopeV496,type SandboxEventV496} from "../lib/admin/scoring-capture-receipt-v4-9-6.ts";
const h=(c:string)=>`sha256:${c.repeat(64)}`;
const user="fictitious-player",run="fictitious-mission";
const events:SandboxEventV496[]=[
 {eventId:"evt-1",userId:user,runId:run,stepId:"step-1",kind:"mission_answer",revision:11,
  prevHash:h("0"),chainHash:h("1"),payloadHash:h("d"),contentReleaseId:"synthetic-v496",presentationHash:h("e")},
 {eventId:"evt-2",userId:user,runId:run,stepId:"step-2",kind:"mission_answer",revision:12,
  prevHash:h("1"),chainHash:h("2"),payloadHash:h("d"),contentReleaseId:"synthetic-v496",presentationHash:h("e")},
 {eventId:"evt-3",userId:user,runId:run,stepId:"step-3",kind:"mission_answer",revision:13,
  prevHash:h("2"),chainHash:h("3"),payloadHash:h("d"),contentReleaseId:"synthetic-v496",presentationHash:h("e")},
];
const base:SandboxEnvelopeV496={origin:"synthetic_lab_only",userId:user,runId:run,contentReleaseId:"synthetic-v496",
  modelVersion:"candidate4.9.1-shadow",configHash:h("a"),captureOutcome:"envelope_consistent",
  expectedStepIds:["step-1","step-2","step-3"],events,
  before:{boundary:"before",userId:user,runId:run,revision:10,chainHash:h("0"),boundaryEventId:"evt-1",
    contentReleaseId:"synthetic-v496",modelVersion:"candidate4.9.1-shadow",configHash:h("a"),score:null},
  after:{boundary:"after",userId:user,runId:run,revision:13,chainHash:h("3"),boundaryEventId:"evt-3",
    contentReleaseId:"synthetic-v496",modelVersion:"candidate4.9.1-shadow",configHash:h("a"),score:null}};
let n=0;
const good=(sample:SandboxEnvelopeV496,name:string)=>{const v=inspectSandboxEnvelopeV496(sample);assert.equal(v.status,"structurally_coherent_only",name); n++;
 assert.equal(v.historicallyAttested,false);assert.equal(v.historicalDelta,null);assert.equal(v.canActivateScoring,false);};
const block=(sample:SandboxEnvelopeV496,name:string)=>{const v=inspectSandboxEnvelopeV496(sample);assert.equal(v.status,"blocked",name);
 assert.ok(v.failures.length>0,name);assert.equal(v.historicalDelta,null);assert.equal(v.historicallyAttested,false);n++;};
good(base,"valid synthetic envelope");
good({...base,events:[...events].reverse()},"unordered ledger input normalized");
good({...base,events:[...events,events[0]]},"exact transport replay deduplicated");
block({...base,events:[...events,{...events[0],payloadHash:h("f")}]},"contradictory replay");
block({...base,events:events.slice(0,2)},"missing canonical event");
block({...base,events:[events[0],{...events[1],revision:11},events[2]]},"duplicate revision");
block({...base,events:[events[0],{...events[1],revision:14},events[2]]},"missing revision");
block({...base,events:[events[0],{...events[1],prevHash:h("9")},events[2]]},"hash chain broken");
block({...base,events:[events[0],{...events[1],kind:"diagnostic_answer",runId:null,stepId:null},events[2]]},"diagnostic intervenes");
block({...base,events:[{...events[0],userId:"intruder"},events[1],events[2]]},"mixed player");
block({...base,events:[{...events[0],runId:"other-run"},events[1],events[2]]},"mixed mission");
block({...base,events:[{...events[0],contentReleaseId:"other-release"},events[1],events[2]]},"mismatched content release");
block({...base,events:[{...events[0],presentationHash:null},events[1],events[2]]},"missing question presentation fingerprint");
block({...base,before:{...base.before!,revision:11}},"before too late");
block({...base,after:{...base.after!,revision:12}},"after too early");
block({...base,after:{...base.after!,chainHash:h("f")}},"after digest mismatch");
block({...base,after:{...base.after!,modelVersion:"changed"}},"model pin mismatch");
block({...base,before:{...base.before!,configHash:h("f")}},"config pin mismatch");
block({...base,after:{...base.after!,score:502 as never}},"real score not allowed inside envelope");
block({...base,captureOutcome:"blocked_overlap"},"database blocked overlap");
block({...base,origin:"untrusted_external"},"untrusted payload always rejected");
block({...base,expectedStepIds:["step-1","step-1","step-3"]},"non-distinct expected steps");
block({...base,before:{...base.before!,userId:"intruder"}},"cross-user before snapshot");
block({...base,after:{...base.after!,runId:"other-run"}},"cross-mission after snapshot");
block({...base,events:[{...events[0],revision:5},events[1],events[2]]},"event before snapshot");
const pending=inspectSandboxEnvelopeV496({...base,after:null,captureOutcome:"pending"});
assert.equal(pending.status,"incomplete");assert.equal(pending.historicalDelta,null);n++;
const copied=JSON.parse(JSON.stringify(base)) as SandboxEnvelopeV496;
assert.deepEqual(inspectSandboxEnvelopeV496(copied),inspectSandboxEnvelopeV496(base));n++;
const sql=readFileSync("sql/v496_isolated_lab.sql","utf8");
const qa=readFileSync("sql/v496_isolated_qa.sql","utf8");
assert.match(sql,/SECURITY INVOKER/);
assert.match(sql,/FOR UPDATE/);
assert.match(sql,/REVOKE ALL ON ALL FUNCTIONS/);
assert.match(sql,/v496_events_immutable/);
assert.match(sql,/CHECK\(score IS NULL\)/);
assert.match(sql,/historicallyAttested.*false/);
assert.doesNotMatch(sql,/\b(public\.(attempts|mission_runs|user_knowledge_states|xp_events)|DROP SCHEMA public|SECURITY DEFINER)\b/i);
assert.match(qa,/ROLLBACK;/);
assert.match(qa,/QA injected event failure/);
assert.match(qa,/blocked_overlap/);
console.log(`PASS V4.9.6: ${n} deterministic envelope cases; SQL staging-only design checks; no real historical delta or activation.`);
