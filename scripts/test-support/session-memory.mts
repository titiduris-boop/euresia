// Local transport only: executes production services without opening a socket.
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isMissionCompletionXpEligibleV1 } from "../../lib/gamification/mission-xp-eligibility-v1.ts";

export type Row = Record<string, unknown>;
export const tables: Record<string, Row[]> = {};
export const state = { user: { id: "player" } as { id: string } | null, failTable: "", rpcCalls: 0 };
let sequence = 0;
const now = "2026-09-30T12:00:00.000Z";
function synchronize(run: Row) {
  if (!run.session_slot_id) return;
  const slot = tables.session_slots.find(row => row.id === run.session_slot_id);
  const session = tables.learning_sessions.find(row => row.id === run.learning_session_id);
  if (!slot || !session) return;
  Object.assign(slot, { status: run.status, started_at: run.started_at, completed_at: run.completed_at });
  session.started_at ??= run.started_at;
  session.status = tables.session_slots.filter(row => row.learning_session_id === session.id).every(row => row.status === "completed") ? "completed" : "in_progress";
  if (session.status === "completed") session.completed_at ??= run.completed_at;
}
export const admin = {
  from(table: string) {
    const filters: ((row: Row) => boolean)[] = [];
    const orders: [string, boolean][] = [];
    let single = false, limit = Infinity, start = 0, end = Infinity;
    let action = "read", values: Row[] = [], update: Row = {}, conflict: string[] = [], head = false;
    const query = {
      select(_fields?: string, options?: { head?: boolean }) { head = options?.head ?? false; return query; },
      eq(key: string, value: unknown) { filters.push(row => row[key] === value); return query; },
      neq(key: string, value: unknown) { filters.push(row => row[key] !== value); return query; },
      in(key: string, values: unknown[]) { filters.push(row => values.includes(row[key])); return query; },
      is(key: string, value: unknown) { filters.push(row => (row[key] ?? null) === value); return query; },
      not(key: string, _op: string, value: unknown) { filters.push(row => (row[key] ?? null) !== value); return query; },
      lt(key: string, value: unknown) { filters.push(row => Number(row[key]) < Number(value)); return query; },
      gte(key: string, value: string) { filters.push(row => String(row[key]) >= value); return query; },
      lte(key: string, value: string) { filters.push(row => String(row[key]) <= value); return query; },
      order(key: string, options?: { ascending?: boolean }) { orders.push([key, options?.ascending !== false]); return query; },
      limit(value: number) { limit = value; return query; },
      range(a: number, b: number) { start = a; end = b + 1; return query; },
      single() { single = true; return query; },
      maybeSingle() { single = true; return query; },
      insert(value: Row | Row[]) { action = "insert"; values = Array.isArray(value) ? value : [value]; return query; },
      update(value: Row) { action = "update"; update = value; return query; },
      upsert(value: Row, options: { onConflict: string }) { action = "upsert"; values = [value]; conflict = options.onConflict.split(","); return query; },
      then(resolve: (result: unknown) => unknown) {
        if (state.failTable === table) return Promise.resolve({ data: null, error: new Error("Injected storage failure") }).then(resolve);
        tables[table] ??= [];
        let rows = tables[table].filter(row => filters.every(filter => filter(row)));
        if (action === "insert" || action === "upsert") {
          rows = [];
          for (const value of values) {
            const existing = action === "upsert" ? tables[table].find(row => conflict.every(key => row[key] === value[key])) : null;
            const duplicate = value.id && tables[table].some(row => row.id === value.id)
              || table === "attempts" && value.diagnostic_item_id && tables[table].some(row => row.user_id === value.user_id && row.diagnostic_item_id === value.diagnostic_item_id)
              || table === "mission_runs" && value.session_slot_id && tables[table].some(row => row.session_slot_id === value.session_slot_id)
              || table === "streak_events" && tables[table].some(row => row.user_id === value.user_id && (row.activity_date === value.activity_date || row.source_mission_run_id === value.source_mission_run_id));
            if (duplicate) return Promise.resolve({ data: null, error: { code: "23505" } }).then(resolve);
            const row = existing ? Object.assign(existing, value) : { id: `generated-${++sequence}`, created_at: now, started_at: now, ...value };
            if (!existing) tables[table].push(row);
            rows.push(row);
            if (table === "mission_runs") synchronize(row);
          }
        } else if (action === "update") {
          rows.forEach(row => { Object.assign(row, update); if (table === "mission_runs") synchronize(row); });
        }
        rows.sort((a, b) => {
          for (const [key, ascending] of orders) {
            const difference = typeof a[key] === "number" ? Number(a[key]) - Number(b[key]) : String(a[key]).localeCompare(String(b[key]));
            if (difference) return ascending ? difference : -difference;
          }
          return 0;
        });
        const count = rows.length;
        rows = rows.slice(start, Math.min(end, start + limit));
        // Snapshots match a real HTTP database response, rather than live references.
        return Promise.resolve({ data: head ? null : structuredClone(single ? rows[0] ?? null : rows), error: null, count }).then(resolve);
      },
    };
    return query;
  },
  rpc(name: string, params: Row) {
    // Transport stub only; Step 22 economics and locks are tested in PostgreSQL.
    if (name === "ensure_express_session_league_points_v1") return { single: async () => {
      tables.league_point_events ??= [];
      if (state.failTable === "league_point_events") return { data: null, error: new Error("Injected League failure") };
      const session = tables.learning_sessions.find(row => row.id === params.p_learning_session_id && row.user_id === params.p_user_id);
      if (!session || session.status !== "completed") throw new Error("Completed session required");
      let event = tables.league_point_events.find(row => row.learning_session_id === session.id);
      if (!event) { event = { learning_session_id: session.id, amount: 25 }; tables.league_point_events.push(event); }
      return { data: { league_points_awarded: event.amount }, error: null };
    }};
    if (name !== "ensure_mission_completion_xp_v1") throw new Error(`Unexpected RPC ${name}`);
    state.rpcCalls++;
    return { single: async () => {
      const run = tables.mission_runs.find(row => row.id === params.p_mission_run_id && row.user_id === params.p_user_id);
      if (!run || run.status !== "completed") throw new Error("Completed run required");
      let event = tables.xp_events.find(row => row.mission_run_id === run.id);
      let created = false;
      const previous = tables.mission_runs.filter(row => row.id !== run.id && row.user_id === run.user_id && row.mission_id === run.mission_id && row.status === "completed" && String(row.completed_at) <= String(run.completed_at)).sort((a,b) => String(b.completed_at).localeCompare(String(a.completed_at)))[0];
      if (!event && isMissionCompletionXpEligibleV1({ completedAt: String(run.completed_at), previousCompletedAt: previous ? String(previous.completed_at) : null })) {
        event = { id: `xp-${run.id}`, user_id: run.user_id, mission_run_id: run.id, amount: params.p_amount };
        tables.xp_events.push(event); created = true;
      }
      return { data: { xp_awarded: event?.amount ?? 0, xp_event_created: created, total_xp: tables.xp_events.filter(row => row.user_id === run.user_id).reduce((total,row) => total + Number(row.amount), 0) }, error: null };
    }};
  },
};
const root = new URL("../../", import.meta.url);
(globalThis as Record<string, unknown>).__sessionMemory = { admin, state };
const mocks: Record<string, string> = {
  "server-only": "export {};",
    "next/cache": "export const cacheLife = () => {};",
  "next/server": "export const NextResponse = { json: (body, init) => Response.json(body, init) };",
  "@/lib/supabase/admin": "export const createAdminClient = () => globalThis.__sessionMemory.admin;",
  "@/lib/supabase/server": "export const createClient = async () => ({ from: table => globalThis.__sessionMemory.admin.from(table), auth: { getUser: async () => ({ data: { user: globalThis.__sessionMemory.state.user }, error: null }) } });",
};
registerHooks({ resolve(specifier, context, nextResolve) {
  if (mocks[specifier]) return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
  const url = specifier.startsWith("@/") ? new URL(specifier.slice(2), root) : specifier.startsWith(".") ? new URL(specifier, context.parentURL) : null;
  if (url && !existsSync(fileURLToPath(url)) && existsSync(fileURLToPath(url) + ".ts")) return { url: pathToFileURL(fileURLToPath(url) + ".ts").href, shortCircuit: true };
  return nextResolve(specifier, context);
}});

export function fixture() {
  for (const table of Object.keys(tables)) delete tables[table];
  state.user = { id: "player" }; state.failTable = ""; state.rpcCalls = 0;
  for (const table of ["learning_sessions", "session_slots", "mission_runs", "attempts", "xp_events", "streak_events", "user_streaks", "user_domain_preferences", "user_domain_ratings", "user_global_ratings", "user_rating_history"]) tables[table] = [];
  tables.profiles = [{ id: "player", timezone: "UTC" }];
  tables.missions = [1,2,3,4].map(n => ({ id: `mission-${n}`, slug: `node-${n}`, title: `Connaissance ${n}`, validation_status: "validated", estimated_duration_seconds: 60 }));
  tables.knowledge_nodes = [1,2,3,4].map(n => ({ id: `node-${n}`, slug: `node-${n}`, chapter_id: `chapter-${n}`, base_difficulty: 1, importance: 3, validation_status: "validated" }));
  tables.chapters = [1,2,3,4].map(n => ({ id: `chapter-${n}`, theme_id: `theme-${n}` }));
  tables.themes = [1,2,3,4].map(n => ({ id: `theme-${n}`, domain_id: `domain-${n}` }));
  tables.interactions = [1,2,3,4].flatMap(n => [1,2,3].map(i => ({ id: `interaction-${n}-${i}`, knowledge_node_id: `node-${n}`, validation_status: "validated" })));
  tables.mission_steps = [1,2,3,4].flatMap(n => ["discovery", "comprehension", "reactivation", "challenge"].map((role,i) => ({ id: `step-${n}-${i}`, mission_id: `mission-${n}`, position: i+1, role, interaction_id: i ? `interaction-${n}-${i}` : null })));
  tables.user_knowledge_states = [{ user_id: "player", knowledge_node_id: "node-1", mastery: .6, confidence: .6, current_state: "fragile", successful_reviews: 1, failed_reviews: 2, last_seen_at: "2026-09-20T12:00:00Z", next_review_at: "2026-09-29T12:00:00Z" }];
}
export function request(body: Row) { return new Request("http://localhost/api", { method: "POST", body: JSON.stringify(body) }); }
