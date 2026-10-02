import fs from "node:fs";
import {createClient} from "@supabase/supabase-js";
import {auditCoverage, catalogFromContent, loadApprovedContent} from "./content/mission-factory-v1.mjs";

const args = process.argv.slice(2);
const fixtureIndex = args.indexOf("--fixture");
const fixturePath = fixtureIndex < 0 ? "scripts/fixtures/trainable-knowledge-db-v1.json" : args[fixtureIndex + 1];
if (fixtureIndex >= 0 && (!fixturePath || fixturePath.startsWith("--"))) throw new Error("--fixture requires a path");
const flags = args.filter((_, index) => index !== fixtureIndex + 1 || fixtureIndex < 0);
if (flags.some((a) => !["--remote", "--write-catalog", "--fixture"].includes(a))) throw new Error("Usage: audit-trainable-knowledge-v1.mjs [--remote] [--fixture path] [--write-catalog]");
if (args.includes("--remote") && fixtureIndex >= 0) throw new Error("Choose remote or fixture");
const approved = loadApprovedContent();
const catalog = catalogFromContent(approved);
const catalogPath = "content/trainable-knowledge-catalog-v1.json";
// Explicit local generation only; no Supabase write capability.
if (args.includes("--write-catalog")) fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2) + "\n");
if (JSON.stringify(JSON.parse(fs.readFileSync(catalogPath, "utf8"))) !== JSON.stringify(catalog)) {
  throw new Error("Approved catalog drift: regenerate with --write-catalog and review the diff");
}
let db;
if (args.includes("--remote")) {
  try { process.loadEnvFile(".env.local"); } catch { /* environment may already be supplied */ }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) throw new Error("Missing Supabase environment");
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY,
    {auth: {persistSession: false, autoRefreshToken: false}});
  db = {};
  const columns = {
    knowledge_nodes: "id,slug,chapter_id,validation_status",
    missions: "id,slug,chapter_id,validation_status",
    interactions: "id,slug,knowledge_node_id,validation_status",
    mission_steps: "id,mission_id,position,role,interaction_id,public_payload",
  };
  await Promise.all(Object.entries(columns).map(async ([table, fields]) => {
    db[table] = [];
    for (let from = 0; ; from += 1000) {
      const {data, error} = await client.from(table).select(fields).order("id").range(from, from + 999);
      if (error) throw new Error(`${table}: ${error.message}`);
      db[table].push(...data);
      if (data.length < 1000) break;
    }
  }));
} else {
  db = JSON.parse(fs.readFileSync(fixturePath, "utf8"));
  console.log(`Local DB content fixture captured ${db.captured_at}; use --remote to check current Supabase`);
}
// The default historical snapshot checks only its original canonical content.
// Explicit fixtures and remote mode retain strict coverage of all approved content.
const historicalSlugs = new Set(db.missions
  .filter(mission => mission.validation_status === "validated").map(mission => mission.slug));
const coverage = args.includes("--remote") || fixtureIndex >= 0
  ? approved : approved.filter(({content}) => historicalSlugs.has(content.slug));
const failures = auditCoverage(coverage, db);
console.log(JSON.stringify({approved: approved.length, audited: coverage.length,
  valid: coverage.length - failures.length, failures}, null, 2));
if (failures.length) process.exitCode = 1;
