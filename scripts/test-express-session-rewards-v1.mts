// Runs the real API handlers with an in-memory Supabase transport. The atomic
// award/cooldown itself is exercised against PostgreSQL by test-rewards-xp-v1.mts.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = new URL("../", import.meta.url);
const state = { admin: null as unknown, user: { id: "player" } as { id: string } | null };
(globalThis as Record<string, unknown>).__rewardsTest = state;
const mocks: Record<string, string> = {
  "server-only": "export {};",
  "next/server": "export const NextResponse = { json: (body, init) => Response.json(body, init) };",
  "@/lib/supabase/admin": "export const createAdminClient = () => globalThis.__rewardsTest.admin;",
  "@/lib/supabase/server": "export const createClient = async () => ({ auth: { getUser: async () => ({ data: { user: globalThis.__rewardsTest.user }, error: null }) } });",
  "@/lib/gamification/streak-v0": "export const ensureMissionCompletionStreak = async () => ({ currentStreak: 3 });",
  "@/lib/learning/knowledge-rating-service-v0": "export const rebuildKnowledgeRatingV0 = async () => ({ rating: 600 });",
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (mocks[specifier]) return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
    const url = specifier.startsWith("@/")
      ? new URL(specifier.slice(2), root)
      : specifier.startsWith(".") ? new URL(specifier, context.parentURL) : null;
    if (url && !existsSync(fileURLToPath(url)) && existsSync(fileURLToPath(url) + ".ts")) {
      return { url: pathToFileURL(fileURLToPath(url) + ".ts").href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { getExpressSessionRewards } = await import("../lib/gamification/express-session-rewards-v1.ts");
const { POST: next } = await import("../app/api/sessions/express-v1/next/route.ts");
const { POST: complete } = await import("../app/api/mission-runs/complete/route.ts");
const { MISSION_COMPLETED_XP, XP_MODEL_VERSION } = await import("../lib/gamification/xp-v0.ts");

type Row = Record<string, unknown>;
const tables: Record<string, Row[]> = {};
let failTable: string | null = null;
let pageLimit = 1000;
let writes = 0;
let rpcAmount = 15;
const rpcCalls: Row[] = [];
const admin = {
  from(table: string) {
    let rows = [...(tables[table] ?? [])];
    let single = false;
    let update: Row | null = null;
    const query = {
      select() { return query; },
      eq(key: string, value: unknown) { rows = rows.filter((row) => row[key] === value); return query; },
      in(key: string, values: unknown[]) { rows = rows.filter((row) => values.includes(row[key])); return query; },
      not(key: string, operator: string, value: unknown) { if (operator === "is" && value === null) rows = rows.filter((row) => row[key] !== null && row[key] !== undefined); return query; },
      order(key: string) { rows.sort((a, b) => String(a[key]).localeCompare(String(b[key]))); return query; },
      range(start: number, end: number) { rows = rows.slice(start, Math.min(end + 1, start + pageLimit)); return query; },
      single() { single = true; return query; },
      maybeSingle() { single = true; return query; },
      update(value: Row) { update = value; return query; },
      then(resolve: (result: unknown) => unknown) {
        if (table === failTable) return Promise.resolve({ data: null, error: new Error("Read failed") }).then(resolve);
        if (update) { writes++; rows.forEach((row) => Object.assign(row, update)); }
        return Promise.resolve({ data: single ? rows[0] ?? null : rows, error: null }).then(resolve);
      },
    };
    return query;
  },
  rpc(name: string, params: Row) {
    // League economics run in their own PostgreSQL suite; XP assertions stay isolated.
    if (name === "ensure_express_session_league_points_v1") return { single: async () => ({ data: { league_points_awarded: 25 }, error: null }) };
    assert.equal(name, "ensure_mission_completion_xp_v1");
    rpcCalls.push(params);
    return { single: async () => ({ data: { xp_awarded: rpcAmount, xp_event_created: false, total_xp: 115 }, error: null }) };
  },
};
state.admin = admin;

function fixture(amounts = [15, 15, 15]) {
  writes = 0;
  failTable = null;
  pageLimit = 1000;
  tables.learning_sessions = [{ id: "session", user_id: "player", session_type: "express", engine_version: "v1", status: "completed", completed_at: "2026-09-30T12:00:00Z" }];
  tables.session_slots = [1, 2, 3].map((n) => ({ id: `slot-${n}`, learning_session_id: "session", position: n, intention: "discovery", mission_id: `mission-${n}`, status: "completed" }));
  tables.mission_runs = [1, 2, 3].map((n) => ({ id: `run-${n}`, user_id: "player", learning_session_id: "session", session_slot_id: `slot-${n}`, mission_id: `mission-${n}`, status: "completed", completed_at: "2026-09-30T12:00:00Z", correct_answers: n - 1, total_answers: 3 }));
  tables.missions = [1, 2, 3].map((n) => ({ id: `mission-${n}`, title: `Connaissance ${n}` }));
  tables.mission_steps = [];
  tables.attempts = [];
  tables.xp_events = amounts.flatMap((amount, i) => amount ? [{ id: `event-${i}`, user_id: "player", mission_run_id: `run-${i + 1}`, amount }] : []);
  tables.xp_events.push({ id: "historical", user_id: "player", mission_run_id: "old-run", amount: 50 });
  tables.xp_events.push({ id: "foreign", user_id: "other-player", mission_run_id: "run-1", amount: 500 });
  tables.user_streaks = [{ user_id: "player", current_streak: 3, longest_streak: 8, last_active_date: "2026-09-30" }];
}
function request(body: Row) { return new Request("http://localhost/api", { method: "POST", body: JSON.stringify(body) }); }

assert.equal(MISSION_COMPLETED_XP, 15);
assert.equal(XP_MODEL_VERSION, "v1");
fixture();
const response = await next(request({ sessionId: "session" }));
assert.equal(response.status, 200);
const result = await response.json();
assert.equal(result.xpAwarded, 45);
assert.equal(result.totalXp, 95);
assert.equal(result.playerProgress.level, 1);
assert.equal(result.playerProgress.xpRemaining, 5);
assert.equal(result.missions.length, 3);
assert.deepEqual(result.gameplay, { score: 0, accuracy: 0, bestCombo: 0, medal: null, perfect: false });
assert.deepEqual(result.streak, { currentStreak: 3, longestStreak: 8, lastActiveDate: "2026-09-30" });
assert.deepEqual(await (await next(request({ sessionId: "session" }))).json(), result);
assert.equal(writes, 0, "Bilan retries must not write rewards or session state");
console.log("✅ Express API: 45 real XP, authoritative total/level/streak, idempotent retries");

fixture([15, 0, 15]);
const blocked = await (await next(request({ sessionId: "session" }))).json();
assert.equal(blocked.xpAwarded, 30);
assert.equal(blocked.totalXp, 80);
assert.equal(blocked.playerProgress.totalXp, 80);
console.log("✅ Express cooldown: absent XP event means 0 XP, session earns 30 XP");

fixture([50, 15, 15]);
const historical = await (await next(request({ sessionId: "session" }))).json();
assert.equal(historical.xpAwarded, 80);
assert.equal(historical.totalXp, 130);
assert.equal(historical.playerProgress.level, 2);
assert.equal(historical.playerProgress.xpIntoLevel, 30);
assert.equal(tables.xp_events[0].amount, 50);
console.log("✅ Historical rewards included unchanged, level derives from actual total");

fixture();
tables.mission_steps = [1, 2, 3].flatMap(mission => [2, 3, 4].map(position => ({ id: `step-${mission}-${position}`, mission_id: `mission-${mission}`, position, role: position === 4 ? "challenge" : "comprehension" })));
const orderedAnswers = [[true, true, false], [true, true, true], [false, true, true]].flat();
tables.attempts = orderedAnswers.map((is_correct, index) => {
  const slot = Math.floor(index / 3) + 1;
  const step = index % 3 + 2;
  return { id: `attempt-${index}`, user_id: "player", mission_run_id: `run-${slot}`, mission_step_id: `step-${slot}-${step}`, is_correct, created_at: `2026-10-${String(9 - index).padStart(2, "0")}` };
});
const gameplayResult = await (await next(request({ sessionId: "session" }))).json();
assert.deepEqual(gameplayResult.gameplay, { score: 825, accuracy: 78, bestCombo: 3, medal: "silver", perfect: false });
assert.deepEqual((await (await next(request({ sessionId: "session" }))).json()).gameplay, gameplayResult.gameplay);
console.log("✅ Gameplay reconstruction follows slot/step positions across retries and Mission boundaries");

// A custom PostgREST cap below the requested page size must not truncate XP.
fixture();
pageLimit = 2;
for (let i = 0; i < 1100; i++) tables.xp_events.push({ id: `extra-${String(i).padStart(4, "0")}`, user_id: "player", mission_run_id: `standalone-${i}`, amount: 15 });
const paged = await getExpressSessionRewards({ admin: admin as never, userId: "player", missionRunIds: ["run-1", "run-2", "run-3", "run-1"] });
assert.equal(paged.totalXp, 16595);
assert.equal(paged.xpAwarded, 45);
assert.equal(paged.playerProgress.totalXp, paged.totalXp);
console.log("✅ All XP pages included; duplicate run IDs and foreign user events excluded");

fixture([0, 0, 0]);
tables.user_streaks = [];
const zero = await (await next(request({ sessionId: "session" }))).json();
assert.equal(zero.xpAwarded, 0);
assert.equal(zero.totalXp, 50);
assert.equal(zero.streak.currentStreak, 0);
for (const table of ["xp_events", "user_streaks"]) {
  failTable = table;
  const expectedError = console.error;
  console.error = () => {};
  try { assert.equal((await next(request({ sessionId: "session" }))).status, 500); }
  finally { console.error = expectedError; }
}
failTable = null;
state.user = { id: "other-player" };
assert.equal((await next(request({ sessionId: "session" }))).status, 404);
state.user = null;
assert.equal((await next(request({ sessionId: "session" }))).status, 401);
state.user = { id: "player" };
console.log("✅ Zero-XP session, missing streak, read failures and session ownership");

fixture();
for (const correct of [0, 3]) {
  tables.mission_runs[0].correct_answers = correct;
  for (const awarded of [15, 0, 50]) {
    rpcAmount = awarded;
    const completion = await complete(request({ missionRunId: "run-1", xpAmount: 9999 }));
    assert.equal(completion.status, 200);
    const body = await completion.json();
    assert.equal(body.xpAwarded, awarded);
    assert.equal(body.correctAnswers, correct);
    assert.equal(body.playerProgress.level, 2);
    assert.equal(rpcCalls.at(-1)?.p_amount, 15);
    assert.equal(rpcCalls.at(-1)?.p_model_version, "v1");
  }
}
console.log("✅ Mission completion API: fixed 15 XP RPC input independent of score, actual 15/0/50 XP output");
