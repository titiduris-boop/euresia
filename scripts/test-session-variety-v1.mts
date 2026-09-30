import assert from "node:assert/strict";
import { planExpressSessionV1, type MissionCandidateV1 } from "../lib/learning/session-planner-v1.ts";

const now = "2026-09-30T12:00:00.000Z";
function candidate(id: string, extra: Partial<MissionCandidateV1> = {}): MissionCandidateV1 {
  return {
    missionId: id, missionSlug: id, knowledgeNodeId: `node-${id}`, domainId: id,
    baseDifficulty: 3, importance: 3, mastery: .6, confidence: .6,
    currentState: "learning", nextReviewAt: null, lastSeenAt: "2026-09-20T12:00:00Z",
    successfulReviews: 0, failedReviews: 0, domainPreferencePosition: null,
    domainRating: null, completedRecently: false,
    lastCompletedAt: null, recentCompletionCount: 0, recentDomainCompletionCount: 0,
    ...extra,
  };
}
function plan(candidates: MissionCandidateV1[], maxSlots = 1) {
  return planExpressSessionV1({ candidates, context: {
    globalRating: 600, completedExpressSessionCount: 0, now, maxSlots,
  }});
}
function test(name: string, fn: () => void) { fn(); console.log(`✅ ${name}`); }

test("Completion a few hours ago loses to a fresh mission", () => {
  assert.equal(plan([candidate("a-recent", { lastCompletedAt: "2026-09-30T10:00:00Z", recentCompletionCount: 1 }), candidate("z-fresh")]).slots[0].missionId, "z-fresh");
});
test("Multiple completions lose to a single completion at the same recency", () => {
  const lastCompletedAt = "2026-09-28T12:00:00Z";
  assert.equal(plan([candidate("a-many", { lastCompletedAt, recentCompletionCount: 4 }), candidate("z-once", { lastCompletedAt, recentCompletionCount: 1 })]).slots[0].missionId, "z-once");
});
test("A due review can win despite maximum repetition and domain penalties", () => {
  const result = plan([candidate("due", { nextReviewAt: now, lastCompletedAt: "2026-09-30T10:00:00Z", recentCompletionCount: 20, recentDomainCompletionCount: 20 }), candidate("fresh")]);
  assert.equal(result.slots[0].missionId, "due");
  assert.match(result.slots[0].selectionReason, /review_due/);
});
test("Recent domain exposure breaks comparable pedagogical choices", () => {
  assert.equal(plan([candidate("a-exposed", { recentDomainCompletionCount: 4 }), candidate("z-varied")]).slots[0].missionId, "z-varied");
});
test("A weak domain can beat recent domain exposure", () => {
  const unseen = { mastery: null, confidence: null, currentState: null, lastSeenAt: null } as const;
  assert.equal(plan([candidate("z-weak", { ...unseen, domainRating: 300, baseDifficulty: 1, recentDomainCompletionCount: 30 }), candidate("a-other", unseen)]).slots[0].missionId, "z-weak");
});
test("History signals are bounded and input order is irrelevant", () => {
  const a = candidate("a", { recentCompletionCount: 4, recentDomainCompletionCount: 4 });
  const b = candidate("b");
  assert.deepEqual(plan([a,b]), plan([b,a]));
  assert.deepEqual(plan([a]), plan([{ ...a, recentCompletionCount: 1000, recentDomainCompletionCount: 1000 }]));
});
test("Completion recency drops exactly at 24 hours", () => {
  const score = (lastCompletedAt: string) => plan([candidate("only", { lastCompletedAt, recentCompletionCount: 1 })]).slots[0].priorityScore;
  assert.ok(score("2026-09-29T12:00:00.001Z") < score("2026-09-29T12:00:00.000Z"));
  assert.equal(score("2026-09-29T12:00:00.000Z"), score("2026-09-29T11:59:59.999Z"));
});
test("No duplicate mission or node within a session", () => {
  const result = plan([candidate("a"), candidate("a"), candidate("b", { knowledgeNodeId: "node-a" }), candidate("c"), candidate("d")], 3);
  assert.equal(result.slots.length, 3);
  assert.equal(new Set(result.slots.map(s => s.missionId)).size, 3);
  assert.equal(new Set(result.slots.map(s => s.knowledgeNodeId)).size, 3);
});
test("A completed mission without a knowledge state is not rediscovered", () => {
  const completed = candidate("completed", {
    mastery: null, confidence: null, currentState: null, lastSeenAt: null,
    lastCompletedAt: "2026-09-30T10:00:00Z", recentCompletionCount: 1,
  });
  assert.doesNotMatch(plan([completed]).slots[0].selectionReason, /unseen/);
  assert.notEqual(plan([completed]).slots[0].intention, "discovery");
});
test("Tomorrow's review does not soften today's repetition", () => {
  const soon = candidate("a-soon", {
    nextReviewAt: "2026-10-01T12:00:00Z", lastCompletedAt: "2026-09-30T10:00:00Z",
    recentCompletionCount: 4,
  });
  assert.equal(plan([soon, candidate("z-fresh")]).slots[0].missionId, "z-fresh");
});
