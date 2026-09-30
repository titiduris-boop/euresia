// Run after the 20F SQL fixture in a disposable PostgreSQL Docker container.
// node scripts/test-rewards-xp-v1.mts <container> <database>
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { MISSION_COMPLETED_XP, XP_MODEL_VERSION } from "../lib/gamification/xp-v0.ts";
import { getPlayerLevelProgress } from "../lib/gamification/player-level-v0.ts";

const exec = promisify(execFile);
const container = process.argv[2] ?? "culture-point-g-20g-test";
const database = process.argv[3] ?? "test20g";
async function sql(query: string) {
  const { stdout } = await exec("docker", ["exec", container, "psql", "-U", "postgres", "-d", database, "-v", "ON_ERROR_STOP=1", "-At", "-c", query]);
  return stdout.trim();
}
async function award(run: number, user = 3) {
  return JSON.parse(await sql(`select row_to_json(r) from ensure_mission_completion_xp_v1(test_uuid(${user}), test_uuid(${run}), ${MISSION_COMPLETED_XP}, '${XP_MODEL_VERSION}') r`));
}
await sql(`insert into auth.users values (test_uuid(3)), (test_uuid(4))`);
await sql(`select test_run(1101, 11, '2026-09-30 12:00Z', 3)`);
assert.equal((await award(1101)).xp_awarded, 15);
assert.equal((await award(1101)).xp_event_created, false);
await sql(`select test_run(1102, 11, '2026-09-30 13:00Z', 3)`);
assert.equal((await award(1102)).xp_awarded, 0);
assert.equal((await award(1102)).xp_awarded, 0);
assert.equal(await sql(`select count(*) from xp_events where user_id = test_uuid(3)`), "1");
assert.equal(await sql(`select metadata->>'model_version' from xp_events where mission_run_id = test_uuid(1101)`), "v1");
console.log("✅ Real RPC: 15 XP, V1 metadata, 0 XP cooldown, idempotent retries");

const oldBefore = await sql(`select row_to_json(x) from xp_events x where mission_run_id = test_uuid(802)`);
assert.equal((await award(802, 1)).xp_awarded, 50);
assert.equal(await sql(`select row_to_json(x) from xp_events x where mission_run_id = test_uuid(802)`), oldBefore);
console.log("✅ Existing 50 XP event remains byte-for-byte unchanged after V1 retry");

// Add the real session schema; production migrations remain untouched.
await exec("docker", ["exec", container, "psql", "-U", "postgres", "-d", database, "-v", "ON_ERROR_STOP=1", "-f", "/workspace/supabase/migrations/20260928181731_session_engine_foundation.sql", "-f", "/workspace/supabase/migrations/20260928182349_session_lifecycle.sql"]);
async function session(id: number, user: number, missionIds: number[], runBase: number) {
  await sql(`insert into learning_sessions (id, user_id, engine_version) values (test_uuid(${id}), test_uuid(${user}), 'v1')`);
  for (const [i, mission] of missionIds.entries()) {
    const run = runBase + i;
    await sql(`insert into session_slots (id, learning_session_id, position, intention, mission_id, selection_reason)
      values (test_uuid(${run + 100}), test_uuid(${id}), ${i + 1}, 'discovery', test_uuid(${mission}), 'test');
      insert into mission_runs (id, user_id, mission_id, learning_session_id, session_slot_id, status, completed_at, correct_answers, total_answers)
      values (test_uuid(${run}), test_uuid(${user}), test_uuid(${mission}), test_uuid(${id}), test_uuid(${run + 100}), 'completed', '2026-09-30 14:00Z', ${i}, 3)`);
    await award(run, user);
  }
}
async function sessionXp(id: number, user: number) {
  return Number(await sql(`select coalesce(sum(x.amount), 0) from xp_events x join mission_runs r on r.id = x.mission_run_id
    where r.learning_session_id = test_uuid(${id}) and r.user_id = test_uuid(${user}) and x.user_id = test_uuid(${user})`));
}
await session(2000, 3, [12, 13, 14], 2100);
assert.equal(await sessionXp(2000, 3), 45);
await session(3000, 4, [12, 13, 14], 3100);
// A prior run within 24h for a different player's next session.
await sql(`select test_run(3200, 15, '2026-09-30 13:00Z', 4)`);
assert.equal((await award(3200, 4)).xp_awarded, 15);
await session(4000, 4, [15, 16, 17], 4100);
assert.equal(await sessionXp(4000, 4), 30);
for (const run of [4100, 4101, 4102]) await award(run, 4);
assert.equal(await sessionXp(4000, 4), 30);
assert.equal(await sql(`select count(*) from xp_events x join mission_runs r on r.id = x.mission_run_id where r.learning_session_id = test_uuid(4000)`), "2");
const total = Number(await sql(`select sum(amount) from xp_events where user_id = test_uuid(4)`));
assert.equal(total, 90);
assert.equal(getPlayerLevelProgress(total).level, 1);
assert.equal(getPlayerLevelProgress(total).xpRemaining, 10);
console.log("✅ Real Express runs/events: 45 XP, 30 XP with cooldown, retries, level from lifetime events");

// Three equally eligible missions, with completely different answer scores.
for (const [i, correct] of [0, 1, 3].entries()) {
  const run = 5100 + i;
  await sql(`select test_run(${run}, ${18 + i}, '2026-09-30 16:00Z', 4);
    update mission_runs set correct_answers = ${correct}, total_answers = 3 where id = test_uuid(${run})`);
  assert.equal((await award(run, 4)).xp_awarded, 15);
}
assert.equal(getPlayerLevelProgress(Number(await sql(`select sum(amount) from xp_events where user_id = test_uuid(4)`))).level, 2);
console.log("✅ Actual RPC awards 15 XP for 0/3, 1/3 and 3/3 correct answers");

await sql(`select test_run(6100, 18, '2026-10-02 12:00Z', 3); select test_run(6101, 18, '2026-10-02 12:01Z', 3)`);
await Promise.all([award(6100), award(6101), award(6100), award(6101)]);
assert.equal(await sql(`select sum(amount) from xp_events where mission_run_id in (test_uuid(6100), test_uuid(6101))`), "15");
assert.equal((await award(6100)).xp_awarded, 15);
assert.equal((await award(6101)).xp_awarded, 0);
console.log("✅ V1 concurrent runs and retries: one immutable 15 XP award");
