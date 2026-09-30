// Execute the actual Factory against local editorial files and memory storage.
// No Supabase client, credentials, environment file or network is used.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fixture, tables } from "./test-support/session-memory.mts";
fixture();
const root = new URL("../content/nodes/", import.meta.url);
const contents = readdirSync(root, { recursive: true }).filter(file => String(file).endsWith(".json")).map(file => JSON.parse(readFileSync(new URL(String(file), root), "utf8"))).filter(content => content.editorial_review?.status === "approved");
assert.ok(contents.length >= 3);
tables.missions = []; tables.mission_steps = [];
tables.knowledge_nodes = contents.map(content => ({ id: content.slug, slug: content.slug, title: content.title, chapter_id: content.chapter, validation_status: "validated" }));
tables.interactions = contents.flatMap(content => content.interactions.map((interaction: { slug: string }) => ({ id: interaction.slug, slug: interaction.slug, knowledge_node_id: content.slug, validation_status: "validated" })));
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier === "@supabase/supabase-js") return { url: "data:text/javascript,export const createClient = () => globalThis.__sessionMemory.admin;", shortCircuit: true };
  return nextResolve(specifier, context);
}});
const saved = { argv: process.argv, loadEnvFile: process.loadEnvFile, log: console.log, url: process.env.NEXT_PUBLIC_SUPABASE_URL, key: process.env.SUPABASE_SECRET_KEY };
process.argv = [process.execPath, "sync-missions.mjs", "--sync"];
process.env.NEXT_PUBLIC_SUPABASE_URL = "http://memory.invalid";
process.env.SUPABASE_SECRET_KEY = "memory-only";
process.loadEnvFile = () => {};
console.log = () => {};
try { await import("../scripts/sync-missions.mjs"); }
finally {
  process.argv = saved.argv; process.loadEnvFile = saved.loadEnvFile; console.log = saved.log;
  if (saved.url === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = saved.url;
  if (saved.key === undefined) delete process.env.SUPABASE_SECRET_KEY; else process.env.SUPABASE_SECRET_KEY = saved.key;
}
assert.equal(tables.missions.length, contents.length);
for (const mission of tables.missions) {
  const content = contents.find(content => content.slug === mission.slug);
  const steps = tables.mission_steps.filter(step => step.mission_id === mission.id).sort((a,b) => Number(a.position) - Number(b.position));
  assert.equal(mission.estimated_duration_seconds, 60);
  assert.deepEqual(steps.map(step => step.role), ["discovery", "comprehension", "reactivation", "challenge"]);
  assert.deepEqual(steps.map(step => step.position), [1,2,3,4]);
  assert.equal(steps[0].interaction_id, null);
  assert.deepEqual(steps[0].public_payload, { body: content.core_idea });
  assert.deepEqual(steps.slice(1).map(step => step.interaction_id), content.interactions.map((interaction: { slug: string }) => interaction.slug));
}
assert.equal(tables.missions.slice(0,3).reduce((sum,row) => sum + Number(row.estimated_duration_seconds), 0), 180);
console.log(`✅ Actual Factory output: ${contents.length} approved nodes, each 1 discovery + 3 interactions, 60s; standard session 180s estimated`);
