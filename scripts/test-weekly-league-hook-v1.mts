import assert from "node:assert/strict";
import { admin, state, tables, fixture, request } from "./test-support/session-memory.mts";
const { POST: next } = await import("../app/api/sessions/express-v1/next/route.ts");
const { ensureExpressSessionLeaguePointsV1, getWeeklyLeagueV1 } = await import("../lib/gamification/weekly-league-v1.ts");
fixture();
tables.learning_sessions.push({ id: "s", user_id: "player", session_type: "express", status: "completed", engine_version: "v1", completed_at: "2026-10-01T12:00Z" });
tables.session_slots.push({ id: "slot", learning_session_id: "s", mission_id: "mission-1", position: 1, intention: "discovery", status: "completed" });
tables.mission_runs.push({ id: "run", user_id: "player", learning_session_id: "s", session_slot_id: "slot", mission_id: "mission-1", status: "completed", completed_at: "2026-10-01T12:00Z", correct_answers: 0, total_answers: 3 });
const old = console.error;
try {
  console.error = () => {};
  state.failTable = "league_point_events";
  assert.equal((await next(request({ sessionId: "s" }))).status, 500);
  assert.equal(tables.learning_sessions[0].status, "completed");
} finally { console.error = old; state.failTable = ""; }
const first = await (await next(request({ sessionId: "s" }))).json();
assert.equal(first.leaguePointsAwarded, 25);
const snapshot = structuredClone(tables);
const doubles = await Promise.all([next(request({ sessionId: "s" })), next(request({ sessionId: "s" }))]);
for (const response of doubles) assert.deepEqual(await response.json(), first);
assert.deepEqual(tables, snapshot);
assert.equal(tables.league_point_events.length, 1);
// Real authoritative amount is passed through; the server never applies a TS tariff.
const fakeAdmin = { rpc(name: string, params: Record<string, unknown>) {
  assert.equal(name, "ensure_express_session_league_points_v1");
  assert.deepEqual(params, { p_user_id: "player", p_learning_session_id: "s" });
  return { single: async () => ({ data: { league_points_awarded: 5 }, error: null }) };
}};
assert.equal(await ensureExpressSessionLeaguePointsV1({ admin: fakeAdmin as never, userId: "player", sessionId: "s" }), 5);
const originalRpc = admin.rpc;
try {
  (admin as unknown as { rpc: unknown }).rpc = (name: string, params: Record<string, unknown>) => {
    assert.equal(name, "get_weekly_league_v1"); assert.deepEqual(params, { p_user_id: "player" });
    return Promise.resolve({ data: { tierLevel: null, standings: [{userId: "00000000-0000-0000-0000-000000000010", email: "private@example.test", displayName: "Joueur 02", rank: 1, leaguePoints: 25, isCurrentUser: true, zone: "maintien"}] }, error: null });
  };
  const publicLeague = await getWeeklyLeagueV1();
  assert.equal(publicLeague.tierLevel, null);
  assert.deepEqual(publicLeague.standings[0], { displayName: "Joueur 02", leaguePoints: 25, rank: 1, isCurrentUser: true, zone: "maintien" });
  assert.doesNotMatch(JSON.stringify(publicLeague), /email|@|userId|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  state.user = null;
  await assert.rejects(getWeeklyLeagueV1, /Authentication required/);
} finally { admin.rpc = originalRpc; }
state.user = { id: "foreign" };
assert.equal((await next(request({ sessionId: "s" }))).status, 404);
assert.deepEqual(tables, snapshot);
console.log("Weekly League hook: completion failure repair, retry/double POST, authoritative amount, authentication/ownership OK");
