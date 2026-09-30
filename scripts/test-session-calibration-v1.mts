import assert from "node:assert/strict";
import { planExpressSessionV1, type MissionCandidateV1 } from "../lib/learning/session-planner-v1.ts";
import { trustedDomainRatingV1 } from "../lib/learning/domain-rating-trust-v1.ts";
import { rebuildKnowledgeStateV0, getEffectiveConfidence } from "../lib/learning/mastery-v0.ts";
const now = "2026-09-30T12:00:00.000Z";
function candidate(id: string, extra: Partial<MissionCandidateV1> = {}): MissionCandidateV1 {
  return { missionId: id, missionSlug: id, knowledgeNodeId: `node-${id}`, domainId: id, baseDifficulty: 1, importance: 3, mastery: null, confidence: null, currentState: null, nextReviewAt: null, lastSeenAt: null, successfulReviews: 0, failedReviews: 0, domainPreferencePosition: null, domainRating: null, completedRecently: false, ...extra };
}
function plan(candidates: MissionCandidateV1[], globalRating = 300, count = 0, maxSlots = 3) {
  const context = { globalRating, completedExpressSessionCount: count, now, maxSlots };
  const before = structuredClone(candidates);
  const result = planExpressSessionV1({ candidates, context });
  assert.deepEqual(candidates, before);
  assert.deepEqual(result, planExpressSessionV1({ candidates: [...candidates].reverse(), context }));
  assert.ok(result.slots.length <= 3);
  assert.equal(new Set(result.slots.map(s => s.missionId)).size, result.slots.length);
  assert.equal(new Set(result.slots.map(s => s.knowledgeNodeId)).size, result.slots.length);
  return result;
}
const fresh = ["a", "b", "c", "d"].map(id => candidate(id));
const newbie = plan([...fresh, candidate("hard", { baseDifficulty: 5 })]);
assert.equal(newbie.slots.length, 3);
assert.equal(new Set(newbie.slots.map(s => s.domainId)).size, 3);
assert.ok(newbie.slots.every(s => s.intention !== "consolidation" && s.targetDifficulty === 1));
assert.ok(newbie.slots.every(s => s.missionId !== "hard"));
assert.deepEqual(newbie.slots.map(s => s.intention), ["progression", "progression", "discovery"]);
console.log("✅ New player: 3 accessible missions, variety and honest fallback intentions");
const seen = { mastery: .6, confidence: .6, currentState: "fragile", lastSeenAt: "2026-09-20T12:00:00Z" } as const;
const due = candidate("due", { ...seen, nextReviewAt: now, lastCompletedAt: "2026-09-30T11:00:00Z", recentCompletionCount: 20, recentDomainCompletionCount: 20 });
const review = plan([due, candidate("healthy", seen), ...fresh]);
assert.equal(review.slots[0].missionId, "due");
assert.equal(review.slots[0].intention, "consolidation");
assert.match(review.slots[0].selectionReason, /review_due/);
console.log("✅ Actual due review outranks recency and maximum history pressure");
const mastered = candidate("mastered", { mastery: .95, confidence: .95, currentState: "mastered", successfulReviews: 5, lastSeenAt: "2026-09-29T12:00:00Z", nextReviewAt: "2026-10-30T12:00:00Z", baseDifficulty: 5 });
const advanced = plan([mastered, candidate("easy"), ...fresh.map(c => ({ ...c, baseDifficulty: 5 }))], 900);
assert.equal(advanced.slots.length, 3);
assert.ok(advanced.slots.every(s => s.missionId !== "mastered" && s.missionId !== "easy" && s.targetDifficulty === 5));
console.log("✅ Advanced player: suitable progression, mastered knowledge excluded when not due");
for (const trusted of [true, false]) {
  const domainRating = trustedDomainRatingV1({ rating: 300, confidence: trusted ? .65 : .64, evidenceCount: 8, estimateStatus: "established" });
  const selection = plan([candidate("domain", { domainRating })], 900, 0, 1).slots[0];
  assert.equal(selection.targetDifficulty, trusted ? 1 : 5);
}
console.log("✅ Domain KR threshold integration: trusted difficulty 1, global fallback difficulty 5");
const loaded = plan([candidate("recent", { ...seen, lastCompletedAt: "2026-09-30T11:00:00Z", recentCompletionCount: 4, recentDomainCompletionCount: 4 }), ...fresh.map(c => ({ ...c, ...seen })), candidate("alias", { ...seen, knowledgeNodeId: "node-a" })]);
assert.ok(loaded.slots.every(s => s.missionId !== "recent"));
assert.equal(new Set(loaded.slots.map(s => s.domainId)).size, 3);
const pressure = (failedReviews: number) => plan([candidate("errors", { ...seen, failedReviews })], 300, 0, 1).slots[0].priorityScore;
assert.ok(pressure(6) > pressure(1));
console.log("✅ Loaded history: no repeats; repeated failures exert greater pressure");
for (let count = 0; count < 9; count++) {
  const rotated = plan([due, ...fresh], 300, count, 99);
  assert.deepEqual(rotated.slots.map(s => s.intention), ["consolidation", "progression", count % 3 === 2 ? "surprise" : "discovery"]);
}
assert.deepEqual(plan([]).slots, []);
assert.equal(plan([fresh[0], fresh[0]]).slots.length, 1);
console.log("✅ Nine-session deterministic rotation, hard 3-slot cap and small-catalog fallbacks");
const attempt = { interactionId: "i", interactionType: "short_answer" as const, interactionDifficulty: 3, isCorrect: true, hintUsed: false, attemptNumber: 1, createdAt: now };
const first = rebuildKnowledgeStateV0([attempt])!;
assert.equal(first.successfulReviews, 1);
assert.equal(first.nextReviewAt, "2026-10-01T12:00:00.000Z");
const repeat = rebuildKnowledgeStateV0([attempt, { ...attempt, createdAt: "2026-09-30T13:00:00Z" }])!;
assert.equal(repeat.successfulReviews, 1);
const spaced = rebuildKnowledgeStateV0([attempt, { ...attempt, createdAt: "2026-10-01T12:00:00Z" }])!;
assert.equal(spaced.successfulReviews, 2);
assert.equal(spaced.nextReviewAt, "2026-10-04T12:00:00.000Z");
assert.ok(getEffectiveConfidence(.8, now, 0, new Date("2026-10-07T12:00:00Z")) < .8);
const failed = rebuildKnowledgeStateV0([attempt, { ...attempt, isCorrect: false, createdAt: "2026-10-01T12:00:00Z" }])!;
assert.equal(failed.failedReviews, 1);
assert.equal(failed.nextReviewAt, "2026-10-02T12:00:00.000Z");
assert.ok(failed.mastery < first.mastery);
console.log("✅ Mastery, confidence decay and spaced repetition use independent learning evidence");
for (const rating of [null, undefined, "", "   ", NaN, Infinity]) {
  assert.equal(trustedDomainRatingV1({ rating, confidence: .8, evidenceCount: 8, estimateStatus: "established" }), null, "Missing/invalid domain rating must fall back to global");
}
assert.equal(trustedDomainRatingV1({ rating: 0, confidence: .65, evidenceCount: 8, estimateStatus: "established" }), 0);
console.log("✅ Missing KR cannot become a trusted zero; real zero is valid");
