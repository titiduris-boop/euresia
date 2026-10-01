// Disposable local PostgreSQL only. No URLs, credentials or remote DB options.
import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
const exec = promisify(execFile);
const root = fileURLToPath(new URL('../', import.meta.url));
const name = `cpg-leagues-v1-${process.pid}`;
const docker = spawnSync('docker', ['info', '--format', '{{.ServerVersion}}'], { encoding: 'utf8' });
if (docker.status !== 0) throw new Error('Local Docker PostgreSQL required; request sandbox approval if socket access is denied.');
async function sql(query) {
  const { stdout } = await exec('docker', ['exec', name, 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-At', '-c', query]);
  return stdout.trim();
}
const uuid = n => `test_uuid(${n})`;
const award = (session, user) => sql(`set role service_role; select league_points_awarded from ensure_express_session_league_points_v1(${uuid(user)},${uuid(session)})`);
try {
  await exec('docker', ['run', '--detach', '--rm', '--name', name, '--network', 'none', '-e', 'POSTGRES_HOST_AUTH_METHOD=trust', '-v', `${root}:/workspace:ro`, 'postgres:17']);
  for (let i = 0; ; i++) {
    const ready = spawnSync('docker', ['exec', name, 'pg_isready', '-h', '127.0.0.1', '-U', 'postgres']);
    if (ready.status === 0) break;
    if (i > 100) throw new Error('PostgreSQL did not become ready');
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  try {
    await exec('docker', ['exec', name, 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-f', '/workspace/scripts/test-weekly-leagues-v1.sql']);
  } catch (error) { console.error(error.stdout, error.stderr); throw error; }
  console.log('PostgreSQL: economy, UTC boundaries, tiers, ranking, privacy and permissions OK');
  // Same event many simultaneous requests, including a response discarded like a timeout.
  await sql(`select test_session(4001,40,'2026-11-02T12:00Z')`);
  await Promise.all(Array.from({ length: 8 }, () => award(4001,40)));
  assert.equal(await sql(`select count(*) from league_point_events where learning_session_id=${uuid(4001)}`),'1');
  assert.match(await award(4001,40), /25$/);
  // Different sessions, same user and UTC day: 25/10/5/0/0 under real row visibility/locks.
  await sql(`select test_session(4010+n,41,'2026-11-02T12:00Z'::timestamptz+n*interval '1 minute') from generate_series(1,5) n`);
  await Promise.all([4011,4012,4013,4014,4015].map(s => award(s,41)));
  assert.equal(await sql(`select string_agg(amount::text,',' order by daily_ordinal) from league_point_events where user_id=${uuid(41)}`),'25,10,5,0,0');
  // 21 simultaneous users start from an empty season: exactly 20 + 1, distinct seats.
  await sql(`select test_session(5000+n,n,'2026-11-09T12:00Z') from generate_series(50,70) n`);
  await Promise.all(Array.from({length:21},(_,i) => award(5050+i,50+i)));
  assert.equal(await sql(`select string_agg(c::text,',' order by c desc) from (select count(*) c from league_memberships m join league_seasons s on s.id=m.season_id where s.starts_at='2026-11-09T00:00Z' group by group_id) q`),'20,1');
  assert.equal(await sql(`select count(*)=count(distinct (group_id,seat_number)) and count(*)=count(distinct (season_id,user_id)) from league_memberships`),'t');
  // Hold a real user lock across an uncommitted completion; next award must wait.
  const holding = sql(`begin; select pg_advisory_xact_lock(hashtextextended('league:user:'||${uuid(42)}::text,0)); select test_session(4201,42,'2026-11-02T12:00Z'); select * from ensure_express_session_league_points_v1(${uuid(42)},${uuid(4201)}); select pg_sleep(1); commit;`);
  for (let i=0;;i++) {
    if (Number(await sql(`select count(*) from pg_locks where locktype='advisory' and granted`)) > 0) break;
    if(i>100) throw new Error('Lock not observed');
  }
  await sql(`select test_session(4202,42,'2026-11-02T12:01Z')`);
  const waiting = award(4202,42);
  await holding;
  assert.match(await waiting,/10$/);
  console.log('PostgreSQL concurrency: same-event retry, timeout retry, concurrent first sessions, 21 arrivals, unique seats/memberships and transaction visibility OK');
} finally {
  await exec('docker', ['stop', name]).catch(() => {});
}
