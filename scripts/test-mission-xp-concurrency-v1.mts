// Run after test-mission-xp-cooldown-v1.sql in a disposable Docker PostgreSQL.
// node scripts/test-mission-xp-concurrency-v1.mts <container> <database>
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const exec = promisify(execFile);
const container = process.argv[2] ?? "culture-point-g-20f-test";
const database = process.argv[3] ?? "test20f";
async function sql(query: string) {
  const { stdout } = await exec("docker", ["exec", container, "psql", "-U", "postgres", "-d", database, "-v", "ON_ERROR_STOP=1", "-At", "-c", query]);
  return stdout.trim();
}
function award(run: number) {
  return sql(`select xp_awarded from ensure_mission_completion_xp_v1(test_uuid(1), test_uuid(${run}), 50, 'v0')`);
}
await sql(`select test_run(901, 9, '2026-09-30 12:00Z'); select test_run(902, 9, '2026-09-30 12:01Z')`);
const results = await Promise.all([award(901), award(902), award(901), award(902)]);
assert.equal(await sql(`select count(*) from xp_events where mission_run_id in (test_uuid(901), test_uuid(902))`), "1");
assert.equal(await sql(`select sum(amount) from xp_events where mission_run_id in (test_uuid(901), test_uuid(902))`), "50");
assert.equal(await award(901), "50");
assert.equal(await award(902), "0");
console.log(`✅ Concurrent runs and retries: one immutable reward (${results.join(", ")})`);

// The first run's completion is uncommitted when the later run starts its RPC.
// Holding the mission lock makes the later reader wait until it can see it.
const hash = `hashtextextended(test_uuid(1)::text || ':' || test_uuid(10)::text, 0)`;
const first = sql(`begin;
select pg_advisory_xact_lock(${hash});
select test_run(1001, 10, '2026-09-30 12:00Z');
select xp_awarded from ensure_mission_completion_xp_v1(test_uuid(1), test_uuid(1001), 50, 'v0');
select pg_sleep(1);
commit;`);
// Poll observable lock ownership instead of relying on scheduling sleeps.
for (let i = 0; ; i++) {
  const locked = await sql(`select count(*) from pg_locks where locktype = 'advisory' and granted`);
  if (Number(locked) > 0) break;
  if (i >= 100) throw new Error("Concurrent transaction did not acquire the lock");
}
await sql(`select test_run(1002, 10, '2026-09-30 12:01Z')`);
const later = award(1002);
await first;
assert.equal(await later, "0");
assert.equal(await sql(`select count(*) from xp_events where mission_run_id in (test_uuid(1001), test_uuid(1002))`), "1");
console.log("✅ Concurrent completion transactions see the committed preceding run after locking");
