// Actual handlers, planner, service, streak and KR; in-memory storage/RPC/trigger.
// Database locking and constraints remain covered by separate PostgreSQL tests.
import assert from "node:assert/strict";
import { fixture, request, tables, state } from "./test-support/session-memory.mts";
const { POST: express } = await import("../app/api/sessions/express-v1/route.ts");
const { POST: next } = await import("../app/api/sessions/express-v1/next/route.ts");
const { POST: start } = await import("../app/api/mission-runs/start/route.ts");
const { POST: complete } = await import("../app/api/mission-runs/complete/route.ts");
// Freeze the clock as well as the database fixtures.
const RealDate = Date;
globalThis.Date = class extends RealDate {
  constructor(value: string | number = "2026-09-30T12:00:00.000Z") { super(value); }
  static now() { return RealDate.parse("2026-09-30T12:00:00.000Z"); }
} as DateConstructor;

fixture();
const created = await express();
assert.equal(created.status, 200);
const session = await created.json();
assert.equal(session.slots.length, 3);
const resumed = await (await express()).json();
assert.equal(resumed.sessionId, session.sessionId);
assert.equal(resumed.resumed, true);
assert.equal(tables.learning_sessions.length, 1);
assert.equal(tables.session_slots.length, 3);
console.log("✅ Repeated Express POST resumes the persisted plan");

const slots = tables.session_slots;
for (const slot of slots.slice(1)) {
  assert.equal((await start(request({ missionId: slot.mission_id }))).status, 409, `Mission ${slot.position} must not start before earlier missions`);
}
assert.equal(tables.mission_runs.length, 0);
slots[0].status = "completed";
assert.equal((await start(request({ missionId: slots[1].mission_id }))).status, 409, "A stale completed slot without a completed run must not unlock Mission 2");
slots[0].status = "pending";
console.log("✅ Direct start rejects Mission 2 and 3 before Mission 1");

for (const [index, slot] of slots.entries()) {
  const [response, simultaneous] = await Promise.all([
    next(request({ sessionId: session.sessionId })),
    next(request({ sessionId: session.sessionId })),
  ]);
  assert.equal(response.status, 200);
  assert.equal(simultaneous.status, 200);
  const active = await response.json();
  assert.equal((await simultaneous.json()).missionRun.id, active.missionRun.id);
  assert.equal(active.currentSlot.position, index + 1);
  const retry = await (await next(request({ sessionId: session.sessionId }))).json();
  assert.equal(retry.missionRun.id, active.missionRun.id);
  const reload = await (await start(request({ missionId: slot.mission_id }))).json();
  assert.equal(reload.missionRunId, active.missionRun.id);
  assert.equal(reload.resumed, true);
  assert.equal(tables.mission_runs.length, index + 1);
  if (index === 1) assert.equal((await start(request({ missionId: slots[2].mission_id }))).status, 409);
  assert.equal((await complete(request({ missionRunId: active.missionRun.id }))).status, 409, "Missing answers must block completion");
  tables.attempts.push(...tables.mission_steps.filter(step => step.mission_id === slot.mission_id && step.role !== "discovery").map(step => ({ id: `attempt-${step.id}`, user_id: "player", mission_run_id: active.missionRun.id, mission_step_id: step.id, is_correct: index > 0, created_at: "2026-09-30T12:00:00Z" })));
  if (index < 2) {
    state.failTable = index === 0 ? "streak_events" : "user_global_ratings";
    const logError = console.error;
    console.error = () => {};
    try {
      assert.equal((await complete(request({ missionRunId: active.missionRun.id }))).status, 500);
      assert.equal(tables.mission_runs[index].status, "completed");
      assert.equal(tables.xp_events.length, index + 1, "XP was persisted before the downstream failure");
    } finally { console.error = logError; state.failTable = ""; }
  }
  const completion = await complete(request({ missionRunId: active.missionRun.id }));
  assert.equal(completion.status, 200);
  const result = await completion.json();
  const events = structuredClone({ xp: tables.xp_events, streak: tables.streak_events, history: tables.user_rating_history });
  const completedAt = tables.mission_runs[index].completed_at;
  const retried = await (await complete(request({ missionRunId: active.missionRun.id }))).json();
  assert.equal(retried.alreadyCompleted, true);
  assert.equal(retried.xpEventCreated, false);
  assert.equal(retried.xpAwarded, 15);
  assert.deepEqual(retried.knowledgeRating, result.knowledgeRating);
  assert.equal(retried.streak.currentStreak, 1);
  assert.equal(tables.mission_runs[index].completed_at, completedAt);
  assert.deepEqual({ xp: tables.xp_events, streak: tables.streak_events, history: tables.user_rating_history }, events);
}
console.log("✅ /next retry, reload, strict sequencing, authoritative answers, completion retries and partial-failure repair: XP/streak/KR");
const summary = await (await next(request({ sessionId: session.sessionId }))).json();
assert.equal(summary.completed, true);
assert.equal(summary.xpAwarded, 45);
assert.equal(summary.totalXp, 45);
const before = structuredClone(tables);
const rpcCalls = state.rpcCalls;
assert.deepEqual(await (await next(request({ sessionId: session.sessionId }))).json(), summary);
assert.deepEqual(tables, before);
assert.equal(state.rpcCalls, rpcCalls);
console.log("✅ Finalization retries return the same summary without new rewards");
// Streak/KR execute even when RPC returns 0 XP on a repeat within 24h.
const run = { ...tables.mission_runs[0], id: "cooldown-run", completed_at: "2026-10-01T00:00:00.000Z", learning_session_id: null, session_slot_id: null };
tables.mission_runs.push(run);
const zero = await (await complete(request({ missionRunId: run.id }))).json();
assert.equal(zero.xpAwarded, 0);
assert.equal(zero.streak.currentStreak, 2, "A new day at 0 XP must still extend the streak");
assert.equal(tables.xp_events.length, 3);
assert.equal(tables.streak_events.length, 2);
assert.deepEqual(zero.knowledgeRating, (await (await complete(request({ missionRunId: tables.mission_runs[0].id }))).json()).knowledgeRating);
console.log("✅ Zero-XP completion still processes streak and coherent KR");
state.user = { id: "foreign" };
assert.equal((await next(request({ sessionId: session.sessionId }))).status, 404);
assert.equal((await complete(request({ missionRunId: run.id }))).status, 404);
state.user = null;
assert.equal((await express()).status, 401);
assert.equal((await start(request({ missionId: "mission-1" }))).status, 401);
console.log("✅ Session/run ownership and authentication");
