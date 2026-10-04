import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { PlayerProgressionFactsV1 } from "../lib/progression/player-progression-model-v1.ts";

const root = new URL("../", import.meta.url);
const state = { user: { id: "player" } as { id: string } | null, authError: null as Error | null,
  rpcError: null as Error | null, calls: [] as Record<string, unknown>[], facts: {} as PlayerProgressionFactsV1 };
(globalThis as Record<string, unknown>).__progressionTest = state;
registerHooks({
  resolve(specifier, context, nextResolve) {
    const mocks: Record<string, string> = {
      "server-only": "export {};",
      react: "export const cache = fn => fn;",
      "@/lib/supabase/server": "export const createClient = async () => ({auth: {getUser: async () => ({data: {user: globalThis.__progressionTest.user}, error: globalThis.__progressionTest.authError})}});",
      "@/lib/supabase/admin": `export const createAdminClient = () => ({rpc: async (name, args) => {
        const s = globalThis.__progressionTest; s.calls.push({name, ...args});
        return {data: s.facts, error: s.rpcError}; }});`,
    };
    if (mocks[specifier]) return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
    const url = specifier.startsWith("@/") ? new URL(specifier.slice(2), root)
      : specifier.startsWith(".") ? new URL(specifier, context.parentURL) : null;
    if (url && !existsSync(fileURLToPath(url)) && existsSync(fileURLToPath(url) + ".ts")) {
      return { url: pathToFileURL(fileURLToPath(url) + ".ts").href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
const { buildPlayerProgressionV1, getRatingEvolution, getRatingProductStatus, KNOWLEDGE_STATE_LABELS } =
  await import("../lib/progression/player-progression-model-v1.ts");
const { getPlayerProgressionV1 } = await import("../lib/progression/player-progression-v1.ts");
const asOf = "2026-10-01T12:00:00Z";
const domainNames = ["Histoire", "Géographie", "Sciences", "Arts & Culture", "Économie", "Politique & Institutions", "Sport"];
const slugs = ["history", "geography", "science", "arts-culture", "economics", "politics-institutions", "sport"];
function empty(): PlayerProgressionFactsV1 {
  return { user_id: "player", as_of: asOf, global_rating: null,
    domains: domainNames.map((name, i) => ({ id: `domain-${i}`, slug: slugs[i], name, sort_order: i + 1 })),
    domain_ratings: [], histories: [], total_xp: 0, streak: null,
    knowledge_summaries: [{ domain_id: null, total_seen: 0, learning_count: 0, fragile_count: 0, mastered_count: 0, review_due_count: 0 }] };
}
function snapshot(id: string, day: number, rating: number, source: "diagnostic" | "mission" = "mission") {
  return { id, created_at: `2026-09-${day}T12:00:00Z`, rating,
    estimate_status: "initial_estimate" as const, model_version: "v0.1",
    source_diagnostic_run_id: source === "diagnostic" ? id : null,
    source_mission_run_id: source === "mission" ? id : null };
}
const facts = empty();
let model = buildPlayerProgressionV1("player", facts);
assert.equal(model.domains.length, 7);
assert.equal(model.knowledgeRating.rating, null);
assert.equal(model.xp.playerProgress.level, 1);
assert.deepEqual(model.streak, { currentStreak: 0, longestStreak: 0, lastActiveDate: null });
assert.equal(model.knowledge.unseenCount, null);
for (const domain of model.domains) {
  assert.equal(domain.rating, null); assert.equal(domain.productStatus, "Pas encore estimé");
  assert.equal(domain.evolution.deltaFromPrevious, null);
}
console.log("✅ No progression, absent streak, seven unrated domains");

const diagnostic = snapshot("diagnostic", 20, 500, "diagnostic");
facts.global_rating = { rating: 500, estimate_status: "initial_estimate", evidence_count: 18 };
facts.domain_ratings = [{ domain_id: "domain-0", ...facts.global_rating }];
facts.histories = [{ scope: "global", domain_id: null, snapshots: [diagnostic], has_more: false, initial_diagnostic: diagnostic },
  { scope: "domain", domain_id: "domain-0", snapshots: [snapshot("d0-diag", 20, 480, "diagnostic")], has_more: false, initial_diagnostic: null }];
model = buildPlayerProgressionV1("player", facts);
assert.equal(model.knowledgeRating.productStatus, "Première estimation");
assert.equal(model.knowledgeRating.isEstablished, false);
assert.equal(model.knowledgeRating.evolution.deltaFromPrevious, null);
assert.equal(model.knowledgeRating.evolution.deltaFromInitialDiagnostic, null);
assert.equal(model.xp.totalXp, 0);
console.log("✅ Diagnostic only is an initial estimate, insufficient deltas remain null");

facts.global_rating = { rating: 540, estimate_status: "established", evidence_count: 44 };
facts.histories[0].snapshots = [snapshot("mission-2", 30, 540), diagnostic, snapshot("mission-1", 25, 520)];
facts.histories[0].snapshots.find((s) => s.id === "mission-2")!.estimate_status = "established";
facts.domain_ratings[0] = { domain_id: "domain-0", rating: 510, estimate_status: "initial_estimate", evidence_count: 5 };
facts.histories[1].snapshots.push(snapshot("domain-mission", 30, 510));
facts.histories.push({ scope: "domain", domain_id: "domain-1", snapshots: [snapshot("geography", 30, 700)], has_more: false, initial_diagnostic: null });
// SQL aggregates actual immutable amounts, including the legacy economy.
facts.total_xp = [50, 15, 15, 15, 15].reduce((sum, xp) => sum + xp, 0);
facts.streak = { current_streak: 3, longest_streak: 8, last_active_date: "2026-09-30" };
// Transport fixture computes the SQL predicate from dates, independently of state.
const states = [
  { state: "learning", due: null, domain: "domain-0" },
  { state: "fragile", due: "2026-10-02T00:00:00Z", domain: "domain-0" },
  { state: "mastered", due: asOf, domain: "domain-0" },
  { state: "learning", due: "2026-09-30T00:00:00Z", domain: "domain-1" },
];
function summary(domain_id: string | null) {
  const rows = states.filter((s) => domain_id === null || s.domain === domain_id);
  return { domain_id, total_seen: rows.length,
    learning_count: rows.filter((s) => s.state === "learning").length,
    fragile_count: rows.filter((s) => s.state === "fragile").length,
    mastered_count: rows.filter((s) => s.state === "mastered").length,
    review_due_count: rows.filter((s) => s.due && Date.parse(s.due) <= Date.parse(asOf)).length };
}
facts.knowledge_summaries = [summary(null), summary("domain-0"), summary("domain-1")];
model = buildPlayerProgressionV1("player", facts);
assert.deepEqual(model.knowledgeRating.history.snapshots.map((s) => s.id), ["diagnostic", "mission-1", "mission-2"]);
assert.deepEqual(model.knowledgeRating.evolution, { currentRating: 540, previousRating: 520, deltaFromPrevious: 20, deltaFromInitialDiagnostic: 40 });
assert.equal(model.knowledgeRating.productStatus, "Niveau établi");
assert.equal(model.knowledgeRating.isEstablished, true);
assert.equal(model.domains[0].history.snapshots.length, 2);
assert.equal(model.domains[1].history.snapshots[0].rating, 700);
assert.equal(model.domains[0].evolution.deltaFromPrevious, 30);
assert.equal(model.domains[2].history.snapshots.length, 0);
assert.equal(model.xp.totalXp, 110);
assert.equal(model.xp.playerProgress.level, 2);
assert.equal(model.xp.playerProgress.xpIntoLevel, 10);
assert.deepEqual(model.knowledge, { totalKnown: 4, totalSeen: 4, learningCount: 2, fragileCount: 1, masteredCount: 1, reviewDueCount: 2, unseenCount: null });
assert.equal(model.domains[0].knowledge.reviewDueCount, 1);
assert.equal(model.domains[1].knowledge.learningCount, 1);
assert.equal(model.domains[6].knowledge.totalSeen, 0);
assert.ok(!JSON.stringify(model).includes('"confidence"'));
assert.ok(!JSON.stringify(model).includes('"mastery"'));
console.log("✅ Multiple Missions, separated chronological histories, +20/+40 KR, 50+15 XP, mastery distribution and due review");

const example = model;
const history = model.knowledgeRating.history.snapshots;
assert.equal(getRatingEvolution(490, [history[0], { ...history[2], rating: 490 }]).deltaFromPrevious, -10);
assert.equal(getRatingEvolution(0, [{ ...history[0], rating: 20 }, { ...history[2], rating: 0 }]).deltaFromPrevious, -20);
assert.equal(getRatingEvolution(null, history).deltaFromPrevious, null);
assert.equal(getRatingEvolution(550, history).deltaFromPrevious, null, "Current cache may be ahead of the latest persisted snapshot");
assert.equal(getRatingEvolution(540, history.slice(1), history[0]).deltaFromInitialDiagnostic, 40);
assert.equal(getRatingEvolution(540, history.slice(1)).deltaFromInitialDiagnostic, null);
assert.equal(getRatingProductStatus(null), "Pas encore estimé");
assert.equal(KNOWLEDGE_STATE_LABELS.reviewDue, "À revoir");
facts.histories[0].has_more = true;
facts.histories[0].snapshots = facts.histories[0].snapshots.filter((s) => s.id !== diagnostic.id);
assert.equal(buildPlayerProgressionV1("player", facts).knowledgeRating.history.hasMore, true);
assert.equal(buildPlayerProgressionV1("player", facts).knowledgeRating.evolution.deltaFromInitialDiagnostic, 40);
console.log("✅ Truncated history keeps diagnostic baseline; negative/zero KR and missing history");

state.facts = facts;
model = await getPlayerProgressionV1();
assert.deepEqual(state.calls[0], { name: "get_player_progression_facts_v1", p_user_id: "player", p_history_limit: 100 });
state.user = { id: "other-player" };
await assert.rejects(getPlayerProgressionV1(), /ownership/);
state.facts = { ...empty(), user_id: "other-player" };
const otherModel = await getPlayerProgressionV1();
assert.equal(otherModel.xp.totalXp, 0);
assert.equal(otherModel.knowledgeRating.history.snapshots.length, 0);
assert.equal(otherModel.knowledge.totalSeen, 0);
assert.equal(state.calls.at(-1)?.p_user_id, "other-player");
state.user = null;
const calls = state.calls.length;
await assert.rejects(getPlayerProgressionV1(), /Authentication required/);
assert.equal(state.calls.length, calls);
state.user = { id: "player" };
state.authError = new Error("Auth failed");
await assert.rejects(getPlayerProgressionV1(), /Auth failed/);
state.authError = null;
state.rpcError = new Error("Database failed");
await assert.rejects(getPlayerProgressionV1(), /Database failed/);
console.log("✅ Server identity, two isolated users, ownership guard, auth and read errors");

// Contract checks supplement the memory transport; they do not execute PostgreSQL.
const sql = readFileSync(new URL("../supabase/migrations/20261001120000_player_progression_read_v1.sql", import.meta.url), "utf8");
assert.match(sql, /sum\(amount\)/);
assert.match(sql, /next_review_at <= p_as_of/);
assert.match(sql, /security invoker/);
assert.match(sql, /from public, anon, authenticated/);
assert.match(sql, /to service_role/);
assert.match(sql, /limit greatest\(2, least/);
assert.match(sql, /where s.user_id = p_user_id/);
assert.equal((sql.match(/user_id = p_user_id/g) ?? []).length, 8);
assert.match(sql, /order by h.created_at, h.id/);
assert.doesNotMatch(sql, /\b(insert|update|delete)\b/i);
console.log("✅ Read-only SQL contract: actual XP, due date predicate, bounded histories and server-only permissions");

// Complete synthetic output, reproducible without any production player data.
const examplePath = new URL("../docs/player-progression-v1.example.json", import.meta.url);
if (process.argv.includes("--write-example")) writeFileSync(examplePath, JSON.stringify(example, null, 2) + "\n");
else {
  const historicalExample = JSON.parse(readFileSync(examplePath, "utf8"));
  // Only the product label changed; every stored fact and numeric result still matches.
  for (const domain of historicalExample.domains) {
    if (domain.productStatus === "Estimation initiale") domain.productStatus = "Première estimation";
  }
  assert.deepEqual(historicalExample, example);
}
