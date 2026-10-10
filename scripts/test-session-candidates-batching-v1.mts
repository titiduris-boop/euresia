import assert from "node:assert/strict";
import { fixture, tables, state, admin } from "./test-support/session-memory.mts";
import { selectInBatchesV1, SUPABASE_IN_BATCH_SIZE_V1 } from "../lib/learning/supabase-batched-ids-v1.ts";
const { loadEditorialMissionCandidates } = await import("../lib/learning/session-candidates-v1.ts");

assert.deepEqual(await selectInBatchesV1([], async () => { throw Error("Empty filter must not query"); }), []);
const ids = Array.from({ length: 1050 }, (_, i) => `uuid-${String(i).padStart(4, "0")}`);
const rawBatches: number[] = [];
const pages = await selectInBatchesV1(ids, async batch => {
  rawBatches.push(batch.length);
  assert.ok(batch.length <= SUPABASE_IN_BATCH_SIZE_V1);
  return { data: [...batch], error: null };
});
assert.deepEqual(pages, ids, "No truncation, duplicate or reordering of >1,000 results");
assert.equal(rawBatches.reduce((sum, n) => sum + n, 0), 1050);
await assert.rejects(selectInBatchesV1(ids, async batch => ({
  data: batch[0] === "uuid-0120" ? null : batch, error: batch[0] === "uuid-0120" ? Error("HTTP 400") : null,
})), /HTTP 400/, "Do not mask partial batch failures");

fixture();
const count = 350;
tables.domains = Array.from({ length: 7 }, (_, i) => ({ id: `domain-${i}`, slug: `domain-${i}`, sort_order: i, is_active: true }));
tables.themes = tables.domains.map((d, i) => ({ id: `theme-${i}`, domain_id: d.id }));
tables.chapters = tables.domains.map((d, i) => ({ id: `chapter-${i}`, theme_id: `theme-${i}` }));
tables.missions = Array.from({ length: count }, (_, i) => ({
  id: `mission-${i}`, slug: `knowledge-${i}`, chapter_id: `chapter-${i % 7}`,
  estimated_duration_seconds: 120, validation_status: "validated",
}));
tables.knowledge_nodes = tables.missions.map((m, i) => ({
  id: `knowledge-${i}`, slug: m.slug, chapter_id: m.chapter_id,
  base_difficulty: 2, importance: 3, validation_status: "validated",
}));
tables.interactions = tables.missions.flatMap((m, i) => [2, 3, 4].map((position) => ({
  id: `interaction-${i}-${position}`, knowledge_node_id: `knowledge-${i}`, validation_status: "validated",
})));
tables.mission_steps = tables.missions.flatMap((m, i) => [2, 3, 4].map((position) => ({
  id: `step-${i}-${position}`, mission_id: m.id, position,
  role: ["comprehension", "reactivation", "challenge"][position - 2],
  interaction_id: `interaction-${i}-${position}`,
})));
tables.user_knowledge_states = tables.knowledge_nodes.filter((_, i) => i % 5 === 0).map(n => ({
  user_id: "player", knowledge_node_id: n.id, mastery: .5, confidence: .6, current_state: "learning",
  next_review_at: "2026-10-09T00:00:00Z", last_seen_at: "2026-10-08T00:00:00Z",
  successful_reviews: 1, failed_reviews: 0,
}));
const original = admin.from;
const calls: Record<string, number[]> = {};
(admin as unknown as { from: (table: string) => unknown }).from = (table: string) => {
  const builder = original(table) as unknown as { in: (key: string, values: unknown[]) => unknown };
  const oldIn = builder.in;
  builder.in = (key: string, values: unknown[]) => {
    (calls[table] ??= []).push(values.length);
    assert.ok(values.length <= SUPABASE_IN_BATCH_SIZE_V1, `${table}: oversized .in(${key})`);
    return oldIn(key, values);
  };
  return builder;
};
try {
  const saved = structuredClone(tables);
  const result = await loadEditorialMissionCandidates({ admin, userId: "player", now: new Date("2026-10-10T10:00:00.000Z") });
  assert.equal(result.length, count, "350 missions and 1050 interactions remain fully selectable");
  assert.equal(new Set(result.map(x => x.missionId)).size, count);
  assert.equal(result.filter(x => x.currentState === "learning").length, count / 5);
  assert.equal(calls.mission_steps?.reduce((sum, n) => sum + n, 0), count);
  assert.equal(calls.interactions?.reduce((sum, n) => sum + n, 0), count * 3);
  assert.ok((calls.interactions ?? []).length >= 9, "Interaction filter is chunked");
  assert.deepEqual(tables, saved, "Candidate reads must not mutate any historical game data");
  state.failTable = "interactions";
  await assert.rejects(
    loadEditorialMissionCandidates({ admin, userId: "player", now: new Date("2026-10-10T10:00:00.000Z") }),
    "A failed interaction page cannot be hidden behind a partial result",
  );
  state.failTable = "";
} finally {
  (admin as unknown as { from: typeof original }).from = original;
  state.failTable = "";
}
console.log("PASS 300+ mission loader: 350 missions, 1050 interactions, bounded .in() filters, no truncation, no writes and fail-closed errors");
