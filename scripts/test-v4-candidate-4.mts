import assert from "node:assert/strict";
import {
  candidate4ExpectedSuccess,
  candidate4EffectiveK,
  calculateKnowledgeRatingV4Candidate4,
  type Candidate4Attempt,
} from "../lib/learning/knowledge-rating-v4-candidate-4.ts";
import {
  CANDIDATE4_GUARDED_CONFIG,
  CANDIDATE4_SPEC_CONFIG,
} from "../lib/learning/knowledge-rating-v4-candidate-4-config.ts";

const close = (actual: number, expected: number, tolerance=0.11) => assert.ok(Math.abs(actual - expected) < tolerance, `expected ${expected}, got ${actual}`);
const base: Candidate4Attempt = {
  attemptId: "a-1", contentReleaseId: "synthetic-release-v1", domainId: "science", knowledgeNodeId: "science-node-1",
  interactionId: "science-q-1", sessionId: "session-1",
  answeredAt: "2026-10-01T09:00:00Z", difficulty: 2, importance: 3,
  format: "qcm", optionCount: 4, context: "deep_test", isCorrect: true,
};
const run = (input: Partial<Candidate4Attempt>, guarded = false) => calculateKnowledgeRatingV4Candidate4([{...base, ...input}], guarded ? CANDIDATE4_GUARDED_CONFIG : CANDIDATE4_SPEC_CONFIG);

// Exact numeric acceptance cases in the user proposal: K=40, theta=500.
close(candidate4ExpectedSuccess(500,2,"qcm",4),0.844,0.001);
close(candidate4ExpectedSuccess(500,4,"qcm",4),0.406,0.001);
close(run({difficulty:2,isCorrect:true}).trace[0].appliedDelta,6.3);
close(run({difficulty:2,isCorrect:false}).trace[0].appliedDelta,-33.7);
close(run({difficulty:4,isCorrect:true}).trace[0].appliedDelta,23.7);
close(run({difficulty:4,isCorrect:false}).trace[0].appliedDelta,-16.3);
assert.ok(run({difficulty:4,isCorrect:true}).trace[0].appliedDelta > run({difficulty:2,isCorrect:true}).trace[0].appliedDelta);
assert.ok(run({difficulty:2,isCorrect:false}).trace[0].appliedDelta < run({difficulty:4,isCorrect:false}).trace[0].appliedDelta);

const difficult = (theta:number)=>candidate4ExpectedSuccess(theta,4,"qcm",4);
assert.ok(difficult(800)>difficult(500));
assert.ok(40*(1-difficult(800)) < 40*(1-difficult(500)));
assert.ok(candidate4ExpectedSuccess(500,5,"true_false")>=0.5);
assert.ok(candidate4ExpectedSuccess(500,5,"short_answer")<candidate4ExpectedSuccess(500,5,"qcm",4));
assert.equal(candidate4EffectiveK("initial",0),80);
assert.equal(candidate4EffectiveK("deep_test",0),40);
assert.equal(candidate4EffectiveK("review",0),25);
assert.equal(candidate4EffectiveK("lesson",0),12);
close(candidate4EffectiveK("initial",40),40,0.001);
close(candidate4EffectiveK("initial",200),32,0.001);

const veryEasyWrong = run({difficulty:1,context:"initial",isCorrect:false});
const guardedWrong = run({difficulty:1,context:"initial",isCorrect:false},true);
assert.ok(veryEasyWrong.trace[0].appliedDelta < -50);
assert.ok(guardedWrong.trace[0].appliedDelta >= -32);
assert.equal(guardedWrong.paramsVersion,CANDIDATE4_GUARDED_CONFIG.paramsVersion);
const historical = [
  {...base, attemptId:"a1", interactionId:"q1", knowledgeNodeId:"n1", sessionId:"s1", answeredAt:"2026-10-01T09:00:00Z"},
  {...base, attemptId:"a2", interactionId:"q2", knowledgeNodeId:"n1", sessionId:"s1", answeredAt:"2026-10-01T09:01:00Z"},
  {...base, attemptId:"a3", interactionId:"q3", knowledgeNodeId:"n2", sessionId:"s2", answeredAt:"2026-10-04T09:00:00Z"},
] satisfies Candidate4Attempt[];
const original = structuredClone(historical);
const b = calculateKnowledgeRatingV4Candidate4(historical,CANDIDATE4_GUARDED_CONFIG);
assert.equal(b.domains[0].scoredAnswers,3);
assert.equal(b.domains[0].distinctKnowledge,2);
assert.equal(b.trace[1].sameNodeMultiplier,0.3);
assert.deepEqual(historical, original, "no mutation of input facts");
assert.deepEqual(b,calculateKnowledgeRatingV4Candidate4([...historical].reverse(),CANDIDATE4_GUARDED_CONFIG), "stable timestamp replay");
const double = calculateKnowledgeRatingV4Candidate4([...historical,historical[0]],CANDIDATE4_GUARDED_CONFIG);
assert.equal(double.domains[0].masteryScore,b.domains[0].masteryScore);
assert.equal(double.trace.at(-1)?.status,"scored", "sorted chronological replay keeps the later step");
assert.equal(double.trace.filter(t=>t.status==="duplicate-attempt").length,1);
assert.throws(()=>calculateKnowledgeRatingV4Candidate4([...historical,{...historical[0],isCorrect:false}],CANDIDATE4_GUARDED_CONFIG),/Conflicting payload/);
const repeatedInSession = calculateKnowledgeRatingV4Candidate4([...historical,{...historical[0],attemptId:"a-new",answeredAt:"2026-10-01T09:00:30Z"}],CANDIDATE4_GUARDED_CONFIG);
assert.equal(repeatedInSession.trace.filter(t=>t.status==="same-item-same-session").length,1);
assert.equal(repeatedInSession.domains[0].scoredAnswers,3);
const newSessionRepeat = calculateKnowledgeRatingV4Candidate4([
  historical[0],
  {...historical[0], attemptId:"next", sessionId:"next-session", answeredAt:"2026-10-04T09:00:00Z"},
],CANDIDATE4_GUARDED_CONFIG);
assert.equal(newSessionRepeat.trace[1].repeatMultiplier,0.6);
assert.equal(newSessionRepeat.domains[0].distinctKnowledge,1);

const onlyScience = calculateKnowledgeRatingV4Candidate4(historical,CANDIDATE4_GUARDED_CONFIG);
assert.equal(onlyScience.global?.status,"partial");
assert.equal(onlyScience.global?.domainCount,1);
assert.equal(onlyScience.global?.masteryScore,onlyScience.domains[0].masteryScore,"do not invent six neutral domains");
assert.equal(calculateKnowledgeRatingV4Candidate4([]).global,null);
const withHistory = calculateKnowledgeRatingV4Candidate4([...historical,{
  ...base, domainId:"history", knowledgeNodeId:"history-n1", interactionId:"h-q1", attemptId:"h1", sessionId:"h1",
}],CANDIDATE4_GUARDED_CONFIG);
assert.equal(withHistory.domains.find(d=>d.domainId==="science")?.masteryScore,onlyScience.domains[0].masteryScore,"domain isolation");
assert.equal(withHistory.global?.domainCount,2);

assert.throws(()=>run({format:"qcm",optionCount:undefined}),/optionCount/);
assert.throws(()=>run({answeredAt:"2026-10-01"}),/timestamp/);
assert.throws(()=>run({importance:6 as 1}),/importance/);
assert.throws(()=>run({contentReleaseId:""}),/contentReleaseId/);
assert.ok(Object.isFrozen(CANDIDATE4_SPEC_CONFIG)&&Object.isFrozen(CANDIDATE4_SPEC_CONFIG.kByContext),"versioned default parameters are immutable");
assert.ok(run({format:"short_answer",isCorrect:true}).trace[0].appliedDelta>run({format:"true_false",isCorrect:true}).trace[0].appliedDelta,"short answer conveys more information than true-false at the same difficulty");
assert.throws(()=>calculateKnowledgeRatingV4Candidate4([...historical,{...base,attemptId:"another",domainId:"history",knowledgeNodeId:"n1"}]),/more than one domain/);
assert.throws(()=>calculateKnowledgeRatingV4Candidate4(historical,{...CANDIDATE4_SPEC_CONFIG,logisticScale:0}),/logisticScale/);

// The proposed formula does NOT solve reliability just by number of responses.
const farm = Array.from({length:40},(_,i):Candidate4Attempt=>({
 ...base,attemptId:`farm-${i}`,sessionId:`farm-session-${i}`,
 answeredAt:new Date(Date.parse("2026-10-01T09:00:00Z")+i*86_400_000).toISOString(),
 interactionId:"same-item",knowledgeNodeId:"same-knowledge",isCorrect:true,context:"review",
}));
const farmResult = calculateKnowledgeRatingV4Candidate4(farm,CANDIDATE4_GUARDED_CONFIG);
assert.equal(farmResult.domains[0].distinctKnowledge,1);
assert.ok(farmResult.domains[0].reliability<0.2);
assert.ok(farmResult.domains[0].masteryScore<=1000);
for(const r of [onlyScience,withHistory,farmResult]) {
 for(const d of r.domains){assert.ok(d.masteryScore>=0&&d.masteryScore<=1000); assert.ok(d.reliability>=0&&d.reliability<=1)}
}
console.log("PASS V4 Candidate 4: numeric specification, guessing, K decay, guarded volatility, repeats, reliability, isolation, replay, validation, no mutation");
console.log(JSON.stringify({specEasySuccess:run({difficulty:2,isCorrect:true}).trace[0].appliedDelta,specEasyFailure:run({difficulty:2,isCorrect:false}).trace[0].appliedDelta,specHardSuccess:run({difficulty:4,isCorrect:true}).trace[0].appliedDelta,specHardFailure:run({difficulty:4,isCorrect:false}).trace[0].appliedDelta,initialEasyFailure:veryEasyWrong.trace[0].appliedDelta,guardedInitialEasyFailure:guardedWrong.trace[0].appliedDelta,farmingDistinctKnowledge:farmResult.domains[0].distinctKnowledge,farmingReliability:farmResult.domains[0].reliability}));
