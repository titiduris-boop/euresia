// Release gate: production handlers, local transport; no remote data or writes.
// Existing primary keys now arbitrate standalone starts and same-step retries.
import assert from "node:assert/strict";
import { fixture, request, tables } from "./test-support/session-memory.mts";
const { POST: start } = await import("../app/api/mission-runs/start/route.ts");
const { POST: attempt } = await import("../app/api/attempts/route.ts");
const failures: string[] = [];

fixture();
const starts = await Promise.all([start(request({ missionId: "mission-1" })), start(request({ missionId: "mission-1" }))]);
assert.ok(starts.every(response => response.status === 200));
if (tables.mission_runs.length !== 1) failures.push(`P1: concurrent standalone starts create ${tables.mission_runs.length} active runs (expected 1)`);

fixture();
Object.assign(tables.interactions[0], { interaction_type: "qcm", base_difficulty: 1 });
tables.interaction_solutions = [{ interaction_id: "interaction-1-1", solution_payload: { correct_option_id: "a" }, explanation: "Answer" }];
tables.mission_runs.push({ id: "run", user_id: "player", mission_id: "mission-1", status: "in_progress" });
const body = { interactionId: "interaction-1-1", missionRunId: "run", missionStepId: "step-1-1", answerPayload: { selected_option: "a" } };
const answers = await Promise.all([attempt(request(body)), attempt(request(body))]);
assert.ok(answers.every(response => response.status === 200));
if (tables.attempts.length !== 1) failures.push(`P0: concurrent same-step submissions create ${tables.attempts.length} scored attempts (expected 1), inflating mastery evidence`);
const first = await answers[0].json(), concurrent = await answers[1].json();
assert.equal(first.attemptId, concurrent.attemptId);
assert.equal(first.isCorrect, concurrent.isCorrect);
assert.equal([first, concurrent].filter(answer => answer.attemptCreated).length, 1);
const retried = await (await attempt(request({ ...body, answerPayload: { selected_option: "wrong" } }))).json();
assert.equal(retried.attemptId, first.attemptId);
assert.equal(retried.isCorrect, first.isCorrect, "A retry cannot replace a scored answer");
assert.equal(retried.attemptCreated, false);
assert.equal(tables.attempts.length, 1);
const savedAttempt = structuredClone(tables.attempts[0]);
// Existing non-deterministic IDs remain canonical.
tables.attempts[0].id = "legacy-attempt";
assert.equal((await (await attempt(request(body))).json()).attemptId, "legacy-attempt");
assert.equal(tables.attempts.length, 1);
tables.attempts[0] = savedAttempt;

fixture();
const initial = await (await start(request({ missionId: "mission-1" }))).json();
assert.equal((await (await start(request({ missionId: "mission-1" }))).json()).missionRunId, initial.missionRunId);
tables.mission_runs[0].status = "completed";
const replay = await (await start(request({ missionId: "mission-1" }))).json();
assert.notEqual(replay.missionRunId, initial.missionRunId, "A normal replay still creates a fresh run");
assert.equal(tables.mission_runs.length, 2);
assert.deepEqual(failures, [], "RC1 Mission concurrency release gate");
console.log("PASS RC1 standalone Mission and answer concurrency");
