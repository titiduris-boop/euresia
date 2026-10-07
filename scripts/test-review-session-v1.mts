import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { planReviewSessionV1 } from "../lib/learning/review-session-planner-v1.ts";
import type { MissionCandidateV1 } from "../lib/learning/session-planner-v1.ts";
const now = "2026-10-07T12:00:00.000Z";
function c(id: string, extra: Partial<MissionCandidateV1> = {}): MissionCandidateV1 { return {
  missionId: id, missionSlug: id, knowledgeNodeId: `node-${id}`, domainId: `domain-${id}`, baseDifficulty: 3, importance: 3,
  mastery: .8, confidence: .8, currentState: "mastered", nextReviewAt: null, lastSeenAt: now, successfulReviews: 2, failedReviews: 0,
  domainPreferencePosition: null, domainRating: null, completedRecently: false, lastCompletedAt: null, recentCompletionCount: 0,
  recentDomainCompletionCount: 0, ...extra,
}; }
function plan(candidates: MissionCandidateV1[], maxSlots = 3) { return planReviewSessionV1({ candidates, now, globalRating: 600, maxSlots }); }
const unseen = c("unseen", { currentState: null, mastery: null, confidence: null, lastSeenAt: null });
assert.equal(plan([unseen]).slots.length, 0, "unseen nodes are excluded");
const due = c("due", { nextReviewAt: now });
assert.equal(plan([due]).slots[0]?.missionId, "due", "due node is eligible");
assert.match(plan([due]).slots[0].selectionReason, /review_due/);
assert.equal(plan([c("fragile", { currentState: "fragile", nextReviewAt: "2026-10-10T00:00:00Z" })]).slots.length, 1);
assert.equal(plan([c("learning", { currentState: "learning", nextReviewAt: "2026-10-12T00:00:00Z" })]).slots.length, 1);
assert.equal(plan([c("mastered-future", { nextReviewAt: "2026-10-27T00:00:00Z" })]).slots.length, 0);
assert.equal(plan([c("mastered-due", { nextReviewAt: now })]).slots.length, 1);
const limited = plan([due, c("fragile", { currentState: "fragile" }), c("learning", { currentState: "learning" }), c("low", { mastery: .2, confidence: .2 })]);
assert.equal(limited.slots.length, 3, "maximum three slots");
assert.equal(limited.slots[0].missionId, "due", "due takes first priority");
assert.equal(new Set(limited.slots.map(s => s.knowledgeNodeId)).size, limited.slots.length);
const varied = plan([due, c("fragile-same", { currentState: "fragile", domainId: due.domainId }), c("fragile-other", { currentState: "fragile", domainId: "other-domain" })]);
assert.equal(varied.slots[0].missionId, "due");
assert.equal(varied.slots[1].domainId, "other-domain", "domain variety breaks comparable priority ties");
assert.deepEqual(plan([due, c("fragile", { currentState: "fragile" })]), plan([c("fragile", { currentState: "fragile" }), due]), "deterministic across input order");
assert.equal(plan([]).eligibleCount, 0);
assert.equal(plan([]).slots.length, 0);
const migration = readFileSync(resolve("supabase/migrations/20261007130000_review_session_type_v1.sql"), "utf8");
const foundation = readFileSync(resolve("supabase/migrations/20260928181731_session_engine_foundation.sql"), "utf8");
assert.match(migration, /drop constraint learning_sessions_session_type_check/i);
assert.match(migration, /check \(session_type in \('express', 'review'\)\)/i);
assert.match(foundation, /create unique index learning_sessions_one_active_express_idx[\s\S]*\(\s*user_id,\s*session_type\s*\)[\s\S]*where status in/i);
assert.doesNotMatch(migration, /session_slots|intention/i, "existing intention CHECK stays unchanged");
console.log("✅ Review Session V1 planner checks passed");
