import assert from "node:assert/strict";
import {
  calculateKnowledgeRatingV4Candidate4,
  type Candidate4Attempt,
} from "../lib/learning/knowledge-rating-v4-candidate-4.ts";
import { CANDIDATE4_GUARDED_CONFIG } from "../lib/learning/knowledge-rating-v4-candidate-4-config.ts";
import {
  calculateKnowledgeRatingV4Candidate4Stability as stable,
  C4_V491_STABILITY_POLICY as policy,
} from "../lib/learning/knowledge-rating-v4-candidate-4-stability.ts";

const DAY = 86_400_000;
const first = Date.parse("2026-10-01T10:00:00Z");
const base: Candidate4Attempt = {
  attemptId: "a1", contentReleaseId: "synthetic-v4-9-1", domainId: "science", knowledgeNodeId: "n1",
  interactionId: "i1", sessionId: "s1", answeredAt: new Date(first).toISOString(),
  difficulty: 2, importance: 3, format: "qcm", optionCount: 4,
  context: "review", isCorrect: true, hintUsed: false, attemptNumber: 1,
};
const at = (i: number, overrides: Partial<Candidate4Attempt> = {}): Candidate4Attempt => ({
  ...base, attemptId: `a-${i}`, answeredAt: new Date(first + i * DAY).toISOString(),
  sessionId: `session-${i}`, ...overrides,
});
const score = (a: readonly Candidate4Attempt[]) => stable(a).domains[0]?.masteryScore;
const repeated = Array.from({length: 40}, (_, i) => at(i));
const repeatedGuarded = calculateKnowledgeRatingV4Candidate4(repeated, CANDIDATE4_GUARDED_CONFIG);
const repeatedStable = stable(repeated);
assert.ok(score(repeated) < repeatedGuarded.domains[0].masteryScore, "repeat-farming must yield less than guarded C4");
assert.equal(repeatedStable.domains[0].distinctKnowledge, 1);
assert.equal(repeatedStable.domains[0].reliability, repeatedGuarded.domains[0].reliability);
assert.ok(repeatedStable.domains[0].reliability < 0.2);
const lastRepeatedTrace = repeatedStable.trace.at(-1);
assert.ok(lastRepeatedTrace !== undefined, "repeated trace must not be empty");
assert.ok(lastRepeatedTrace.nodeLifetimeMultiplier <= 0.1);

const distinct = Array.from({length: 40}, (_, i) => at(i, {knowledgeNodeId: `knowledge-${i}`, interactionId: `question-${i}`}));
const distinctStable = stable(distinct);
assert.ok(distinctStable.domains[0].masteryScore > repeatedStable.domains[0].masteryScore + 10, "independent knowledge must count more than repeated same node");
assert.equal(distinctStable.domains[0].distinctKnowledge, 40);
const source = structuredClone(distinct);
const copy = stable(distinct);
assert.deepEqual(distinct, source, "never mutate caller data");
assert.deepEqual(copy, stable([...distinct].reverse()), "stable replay order");

const failures = Array.from({length: 12}, (_, i) => at(i, {
  knowledgeNodeId:`fail-node-${i}`, interactionId:`fail-q-${i}`, sessionId:"same-session",
  answeredAt:new Date(first + i * 10_000).toISOString(),
  difficulty:1, context:"initial", isCorrect:false,
}));
const failureResult = stable(failures);
const sumAbs = failureResult.trace.reduce((s, t) => s + Math.abs(t.appliedDelta), 0);
assert.ok(sumAbs <= policy.maxAbsPerDomainSession + 0.06, `session movement exceeded cap: ${sumAbs}`);
assert.ok(failureResult.trace.some(t => t.limitedBySession), "session cap must activate");
assert.ok(failureResult.trace.every(t => Math.abs(t.appliedDelta) <= CANDIDATE4_GUARDED_CONFIG.maxAbsDelta + 0.01));

const twoDomains = stable([...distinct, at(50, {domainId:"history", knowledgeNodeId:"history-1", interactionId:"history-q1"})]);
assert.equal(twoDomains.domains.find(d => d.domainId === "science")?.masteryScore, distinctStable.domains[0].masteryScore);
assert.equal(twoDomains.global?.status, "partial");
assert.equal(twoDomains.global?.domainCount, 2);
assert.equal(stable([]).global, null);

const duplicate = stable([firstAttempt(), firstAttempt()]);
assert.equal(duplicate.trace.filter(t => t.status === "duplicate-attempt").length, 1);
assert.equal(duplicate.domains[0].scoredAnswers, 1);
assert.throws(() => stable([firstAttempt(), {...firstAttempt(), isCorrect:false}]), /Conflicting payload/);
assert.throws(() => stable([at(0, {contentReleaseId:""})]), /contentReleaseId/);
assert.throws(() => stable([at(0, {format:"qcm", optionCount:undefined})]), /optionCount/);
assert.throws(() => stable([at(0, {context:"made-up" as "review"})]), /context/);
assert.throws(() => stable([at(0)], CANDIDATE4_GUARDED_CONFIG, {...policy, maxAbsPerDomainSession:-1}), /maxAbsPerDomainSession/);
assert.ok(Object.isFrozen(policy));

const lesson = stable(Array.from({length:20}, (_, i)=>at(i, {knowledgeNodeId:`lesson-node-${i}`,interactionId:`lesson-q-${i}`,context:"lesson"})));
const reviews = stable(Array.from({length:20}, (_, i)=>at(i, {knowledgeNodeId:`review-node-${i}`,interactionId:`review-q-${i}`,context:"review"})));
assert.ok(reviews.domains[0].masteryScore > lesson.domains[0].masteryScore, "spaced recalls outweigh fresh lessons");

function firstAttempt(): Candidate4Attempt { return at(0); }
console.log("PASS V4.9.1: immutable replay, versioning, novel knowledge, repeat damping, session cap, domain isolation, idempotence, validation, no mutation");
console.log(JSON.stringify({
  repeat40Guarded:repeatedGuarded.domains[0].masteryScore,
  repeat40Stable:repeatedStable.domains[0].masteryScore,
  distinct40Stable:distinctStable.domains[0].masteryScore,
  failure12SessionAbs:Math.round(sumAbs*100)/100,
  lesson20:lesson.domains[0].masteryScore,
  spacedReview20:reviews.domains[0].masteryScore,
  oneNodeReliability:repeatedStable.domains[0].reliability,
}));
