import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {auditCoverage, catalogFromContent, loadApprovedContent} from "./content/mission-factory-v1.mjs";

const approved = loadApprovedContent();
const original = JSON.parse(fs.readFileSync("scripts/fixtures/trainable-knowledge-db-v1.json", "utf8"));
const historicalSlugs = new Set(original.missions
  .filter(mission => mission.validation_status === "validated").map(mission => mission.slug));
const historicalApproved = approved.filter(({content}) => historicalSlugs.has(content.slug));
assert.ok(approved.length > 0, "Approved catalog must not be empty");
assert.ok(historicalApproved.length > 0, "Historical regression coverage must not be empty");
const content = historicalApproved[0].content;
const node = original.knowledge_nodes.find((n) => n.slug === content.slug);
const mission = original.missions.find((m) => m.slug === content.slug);
const step = original.mission_steps.find((s) => s.mission_id === mission.id && s.position === 4);
const interaction = original.interactions.find((i) => i.id === step.interaction_id);
assert.deepEqual(auditCoverage(historicalApproved, original), []);
assert.deepEqual(catalogFromContent(approved), JSON.parse(fs.readFileSync("content/trainable-knowledge-catalog-v1.json", "utf8")));
for (const mutate of [
  (db) => { db.knowledge_nodes = db.knowledge_nodes.filter((n) => n.id !== node.id); },
  (db) => { db.knowledge_nodes.find((n) => n.id === node.id).validation_status = "draft"; },
  (db) => { db.missions = db.missions.filter((m) => m.id !== mission.id); },
  (db) => { db.missions.find((m) => m.id === mission.id).validation_status = "draft"; },
  (db) => { db.mission_steps = db.mission_steps.filter((s) => s.id !== step.id); },
  (db) => { db.mission_steps.find((s) => s.id === step.id).role = "comprehension"; },
  (db) => { db.mission_steps.find((s) => s.id === step.id).position = 5; },
  (db) => { db.interactions.find((i) => i.id === interaction.id).validation_status = "draft"; },
  (db) => { db.interactions.find((i) => i.id === interaction.id).knowledge_node_id = "another-node"; },
  (db) => { db.interactions.find((i) => i.id === interaction.id).slug = "wrong-editorial-interaction"; },
  (db) => { db.mission_steps.find((s) => s.mission_id === mission.id && s.position === 1).public_payload.body = "wrong discovery"; },
  (db) => { db.mission_steps.find((s) => s.id === step.id).interaction_id = db.mission_steps.find((s) => s.mission_id === mission.id && s.position === 2).interaction_id; },
]) {
  const broken = structuredClone(original); mutate(broken);
  assert.ok(auditCoverage(historicalApproved, broken).some((f) => f.slug === content.slug));
}
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "cpg-coverage-"));
const brokenFixture = structuredClone(original);
brokenFixture.interactions.find((i) => i.id === interaction.id).knowledge_node_id = "foreign-node";
const brokenPath = path.join(temp, "broken.json");
fs.writeFileSync(brokenPath, JSON.stringify(brokenFixture));
try {
  const failedCli = spawnSync(process.execPath, ["scripts/audit-trainable-knowledge-v1.mjs", "--fixture", brokenPath], {encoding: "utf8"});
  if (failedCli.error) throw failedCli.error;
  assert.equal(failedCli.status, 1);
  assert.match(failedCli.stdout + failedCli.stderr, /same Node/);
} finally { fs.rmSync(temp, {recursive: true}); }
// CLI must signal failure, not just print errors, and must never open a remote connection locally.
const cli = spawnSync(process.execPath, ["scripts/audit-trainable-knowledge-v1.mjs"], {encoding: "utf8", env: {...process.env, NEXT_PUBLIC_SUPABASE_URL: "", SUPABASE_SECRET_KEY: ""}});
assert.equal(cli.status, 0, cli.stderr);
const localReport = JSON.parse(cli.stdout.slice(cli.stdout.indexOf("{")));
assert.equal(localReport.approved, approved.length);
assert.equal(localReport.audited, historicalApproved.length);
assert.equal(localReport.valid, historicalApproved.length);
assert.deepEqual(localReport.failures, []);
const aliases = JSON.parse(fs.readFileSync("content/legacy-knowledge-aliases-v1.json", "utf8"));
assert.equal(aliases.length, 1);
const alias = aliases[0];
assert.equal(alias.legacy_id, "b1000000-0000-4000-8000-000000000001");
assert.ok(approved.some(({content}) => content.slug === alias.canonical_slug));
assert.ok(!approved.some(({content}) => content.slug === alias.legacy_slug));
assert.match(fs.readFileSync("supabase/migrations/20260929111822_deduplicate_bastille_knowledge_node.sql", "utf8"), /prise-bastille-14-juillet-1789-legacy-seed/);
const sql = fs.readFileSync("supabase/migrations/20261001140000_trainable_player_knowledge_v1.sql", "utf8");
assert.doesNotMatch(sql, /\b(insert|update|delete|alter table)\b/i);
assert.doesNotMatch(sql.replace(/--[^\n]*/g, ""), /legacy|alias/i, "No historical state substitution or merging in RPC");
console.log(`✅ Historical coverage: ${historicalApproved.length} valid Missions; ${approved.length} approved catalog entries; missing/draft/broken/mixed/repeated/wrong-order/wrong-provenance failures; explicit Bastille alias is documentation only`);
