import assert from "node:assert/strict";
import {
  buildExpressMissionSummaries,
  getExpressIntention,
} from "../lib/learning/express-session-presentation.ts";

// Use the actual fallback intention, even when slot 1 isn't consolidation.
assert.equal(getExpressIntention("discovery").label, "Découverte");
assert.deepEqual(
  ["consolidation", "progression", "discovery", "surprise"].map(
    (intention) => getExpressIntention(intention).label,
  ),
  ["Consolidation", "Progression", "Découverte", "Surprise"],
);
assert.equal(getExpressIntention("unknown-technical-value").label, "Mission");
assert.equal(getExpressIntention("toString").label, "Mission");

const slots = [
  { id: "slot-b", position: 2, intention: "surprise", mission_id: "mission-b" },
  { id: "slot-a", position: 1, intention: "discovery", mission_id: "mission-a" },
];
const missions = [{ id: "mission-a", title: "Les volcans" }];
const runs = [
  // A different run of the same mission must not contaminate this session.
  { session_slot_id: "other-slot", mission_id: "mission-a", status: "completed", correct_answers: 3, total_answers: 3 },
  { session_slot_id: "slot-a", mission_id: "mission-a", status: "completed", correct_answers: 1, total_answers: 3 },
  { session_slot_id: "slot-b", mission_id: "mission-b", status: "completed", correct_answers: 2, total_answers: 3 },
];

assert.deepEqual(buildExpressMissionSummaries(slots, missions, runs), [
  { position: 1, intention: "discovery", title: "Les volcans", correctAnswers: 1, totalAnswers: 3 },
  { position: 2, intention: "surprise", title: "Connaissance travaillée", correctAnswers: 2, totalAnswers: 3 },
]);
assert.equal(slots[0].position, 2, "Presentation must not mutate persisted slot ordering");
assert.deepEqual(buildExpressMissionSummaries([], [], []), []);

const noCompletedRun = buildExpressMissionSummaries([slots[1]], missions, [
  { ...runs[1], status: "in_progress" },
  { ...runs[1], mission_id: "another-mission" },
]);
assert.equal(noCompletedRun[0].totalAnswers, 0);
assert.equal(noCompletedRun[0].correctAnswers, 0);
assert.equal(JSON.stringify(noCompletedRun).includes("mission-a"), false);
assert.equal(JSON.stringify(noCompletedRun).includes("slot-a"), false);

console.log("✅ Express presentation: roles, fallbacks, ordering, session scores, missing metadata, safe payload");
