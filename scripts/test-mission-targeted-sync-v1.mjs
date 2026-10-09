import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { loadContentCatalog } from "./content/catalog-v2.mjs";
import { buildFactorySteps } from "./content/mission-factory-v1.mjs";
import { parseOnlySlugs, selectMissionContent } from "./content/mission-selection-v1.mjs";

// Allow direct `node scripts/test-mission-targeted-sync-v1.mjs` execution as well
// as the npm command, which already supplies the VM flag.
if (typeof vm.SourceTextModule !== "function") {
  execFileSync(process.execPath, ["--experimental-vm-modules", fileURLToPath(import.meta.url)], { stdio: "inherit" });
  process.exit(0);
}

const mathis = ["galilee-lunette-astronomique", "premier-tour-du-monde-magellan-elcano", "sxsw-festival", "toy-story-animation-ordinateur", "nuit-etoilee-van-gogh"];
const option = `--only-slugs=${mathis.join(",")}`;
const catalog = loadContentCatalog();
const approved = selectMissionContent(catalog, null);
const source = fs.readFileSync(new URL("./sync-missions.mjs", import.meta.url), "utf8");

function fixture() {
  const db = { knowledge_nodes: [], interactions: [], missions: [], mission_steps: [] };
  const historical = approved.filter(({ content }) => !mathis.includes(content.slug)).slice(0, 70);
  assert.equal(historical.length, 70);
  for (const { content } of [...historical, ...selectMissionContent(catalog, mathis)]) {
    const node = { id: `node-${content.slug}`, slug: content.slug, chapter_id: "chapter", validation_status: "validated" };
    db.knowledge_nodes.push(node);
    const interactions = content.interactions.map(i => ({ id: `interaction-${i.slug}`, slug: i.slug, knowledge_node_id: node.id, validation_status: "validated" }));
    db.interactions.push(...interactions);
    if (mathis.includes(content.slug)) continue;
    const mission = { id: `mission-${content.slug}`, slug: content.slug, chapter_id: node.chapter_id,
      title: content.title, description: content.core_idea, estimated_duration_seconds: 60, validation_status: "validated" };
    db.missions.push(mission);
    db.mission_steps.push(...buildFactorySteps(content, interactions).map(step => ({ ...step, id: `${mission.id}-${step.position}`, mission_id: mission.id })));
  }
  return db;
}

// Execute the real CLI module in an isolated context. Only its Supabase import is
// replaced; there are no credentials, network calls, env-file reads or disk writes.
async function run(args, db, qualityIssues = null) {
  const calls = [], output = [];
  const context = vm.createContext({
    process: { argv: ["node", "scripts/sync-missions.mjs", ...args], cwd: () => process.cwd(),
      env: { NEXT_PUBLIC_SUPABASE_URL: "https://fixture.invalid", SUPABASE_SECRET_KEY: "fixture" },
      exit(code) { throw Object.assign(new Error("CLI exit"), { exitCode: code }); } },
    console: { log: (...items) => output.push(items.join(" ")), error: (...items) => output.push(items.join(" ")) },
  });
  const createClient = () => ({ from(table) {
    assert.ok(Object.hasOwn(db, table), `Unexpected table: ${table}`);
    let action = "select", payload, single = false;
    const filters = [];
    const query = {
      select() { return query; },
      eq(key, value) { filters.push(row => row[key] === value); return query; },
      in(key, values) { filters.push(row => values.includes(row[key])); return query; },
      order() { return query; },
      single() { single = true; return query; },
      insert(value) { action = "insert"; payload = value; return query; },
      update(value) { action = "update"; payload = value; return query; },
      then(resolve, reject) {
        try {
          let rows = db[table].filter(row => filters.every(filter => filter(row)));
          if (action === "insert") {
            assert.ok(["missions", "mission_steps"].includes(table));
            const row = { ...structuredClone(payload), id: `created-${table}-${db[table].length}` };
            db[table].push(row); rows = [row];
          } else if (action === "update") {
            assert.ok(["missions", "mission_steps"].includes(table));
            rows.forEach(row => Object.assign(row, structuredClone(payload)));
          }
          calls.push({ table, action, rows: structuredClone(rows) });
          resolve({ data: single ? structuredClone(rows[0] ?? null) : structuredClone(rows), error: null });
        } catch (error) { reject(error); }
      },
    };
    return query;
  } });
  const cliModule = new vm.SourceTextModule(source, { context });
  await cliModule.link(async specifier => {
    let exports;
    if (specifier === "@supabase/supabase-js") exports = { createClient };
    else if (qualityIssues !== null && specifier === "./content/quality-gates-v2.mjs") exports = { auditQuality: () => ({ issues: qualityIssues }) };
    else exports = await import(specifier.startsWith(".") ? new URL(specifier, new URL("./sync-missions.mjs", import.meta.url)).href : specifier);
    return new vm.SyntheticModule(Object.keys(exports), function () {
      for (const [key, value] of Object.entries(exports)) this.setExport(key, value);
    }, { context });
  });
  let code = 0;
  try { await cliModule.evaluate(); } catch (error) {
    if (error.exitCode === undefined) throw error;
    code = error.exitCode;
  }
  return { code, calls, output: output.join("\n") };
}

function report(result, expected) {
  for (const [label, count] of Object.entries(expected)) assert.match(result.output, new RegExp(`${label}\\s*:\\s*${count}(?:\\n|$)`));
}

test("valid selections preserve catalogue order; no filter preserves all approved nodes", () => {
  assert.equal(parseOnlySlugs(["--dry-run"]), null);
  assert.deepEqual(parseOnlySlugs([option]), mathis);
  assert.deepEqual(selectMissionContent(catalog, null), catalog.filter(({ content }) => content.editorial_review?.status === "approved"));
  assert.deepEqual(selectMissionContent(catalog, [...mathis].reverse()).map(e => e.content.slug).sort(), [...mathis].sort());
  assert.equal(selectMissionContent(catalog, [mathis[0]]).length, 1);
  assert.throws(() => selectMissionContent([...catalog, catalog.find(e => e.content.slug === mathis[0])], [mathis[0]]), /Duplicate catalogue/);
});

test("every invalid selection fails before any database operation in both modes", async () => {
  const pending = catalog.find(e => e.content.editorial_review?.status !== "approved");
  const invalid = ["--only-slugs", "--only-slugs=", "--only-slugs=,", `--only-slugs=${mathis[0]},`,
    `--only-slugs=,${mathis[0]}`, `--only-slugs=${mathis[0]},,${mathis[1]}`, "--only-slugs=UPPER",
    "--only-slugs=a_b", "--only-slugs= a", "--only-slugs=a ", "--only-slugs=étoile", "--only-slugs=../a",
    "--only-slugs=-a", "--only-slugs=a--b", `--only-slugs=${mathis[0]},${mathis[0]}`,
    `--only-slugs=${mathis[0]},unknown-node`, ...(pending ? [`--only-slugs=${mathis[0]},${pending.content.slug}`] : [])];
  for (const mode of ["--dry-run", "--sync"]) for (const selection of [...invalid.map(arg => [arg]), [option, option]]) {
    const db = fixture(), before = structuredClone(db);
    const result = await run([mode, ...selection], db);
    assert.equal(result.code, 1, selection.join(" "));
    assert.equal(result.calls.length, 0, result.output);
    assert.deepEqual(db, before);
  }
  assert.throws(() => selectMissionContent([{ content: { slug: "pending-node", editorial_review: { status: "pending" } } }], ["pending-node"]), /not approved/);
});

test("Mathis dry-run ignores missing nodes and never reads or writes outside selection", async () => {
  const db = fixture(), before = structuredClone(db);
  const result = await run(["--dry-run", option], db);
  assert.equal(result.code, 0, result.output);
  report(result, { "Approved nodes": 5, "Missions created": 5, "Missions updated": 0, "Missions unchanged": 0,
    "Steps created": 20, "Steps updated": 0, "Steps unchanged": 0, Failures: 0 });
  assert.ok(result.calls.every(call => call.action === "select"));
  assert.ok(result.calls.flatMap(call => call.rows).every(row => mathis.includes(row.slug) || mathis.some(slug => row.knowledge_node_id === `node-${slug}`)));
  assert.deepEqual(db, before);
});

test("unfiltered CLI retains global coverage, including missing-node failures", async () => {
  const db = fixture(), before = structuredClone(db);
  const result = await run(["--dry-run"], db);
  assert.equal(result.code, approved.length > 75 ? 1 : 0, result.output);
  report(result, { "Approved nodes": approved.length, "Missions created": 5, "Missions unchanged": 70,
    "Steps created": 20, "Steps unchanged": 280, Failures: approved.length - 75 });
  assert.deepEqual(db, before);
});

test("simulated sync is idempotent and protects the 70 Missions and 280 steps", async () => {
  const db = fixture(), outside = structuredClone(db);
  const first = await run(["--sync", option], db);
  assert.equal(first.code, 0, first.output);
  report(first, { "Missions created": 5, "Steps created": 20, Failures: 0 });
  const synced = structuredClone(db);
  const second = await run(["--sync", option], db);
  assert.equal(second.code, 0, second.output);
  report(second, { "Missions created": 0, "Missions updated": 0, "Missions unchanged": 5,
    "Steps created": 0, "Steps updated": 0, "Steps unchanged": 20, Failures: 0 });
  assert.ok(second.calls.every(call => call.action === "select"));
  assert.deepEqual(db, synced);
  const target = db.missions.find(m => m.slug === mathis[0]);
  target.title = "Old title";
  db.mission_steps.find(s => s.mission_id === target.id && s.position === 1).public_payload = {};
  const dirty = structuredClone(db);
  const preview = await run(["--dry-run", option], db);
  report(preview, { "Missions updated": 1, "Steps updated": 1, Failures: 0 });
  assert.deepEqual(db, dirty);
  const update = await run(["--sync", option], db);
  assert.equal(update.code, 0, update.output);
  report(update, { "Missions updated": 1, "Steps updated": 1, Failures: 0 });
  assert.deepEqual(db.missions.slice(0, 70), outside.missions);
  assert.deepEqual(db.mission_steps.slice(0, 280), outside.mission_steps);
  assert.deepEqual(db.knowledge_nodes, outside.knowledge_nodes);
  assert.deepEqual(db.interactions, outside.interactions);
});

test("quality errors in selection block all operations; outside errors keep global behavior", async () => {
  const issues = [{ severity: "ERROR", status: "approved", slug: "outside-node", code: "STRUCTURE", message: "bad" }];
  const targeted = await run(["--dry-run", option], fixture(), issues);
  assert.equal(targeted.code, 0, targeted.output);
  for (const mode of ["--dry-run", "--sync"]) {
    const global = await run([mode], fixture(), issues);
    assert.equal(global.code, 1);
    assert.equal(global.calls.length, 0);
    const selected = await run([mode, option], fixture(), [...issues, { ...issues[0], slug: mathis[0] }]);
    assert.equal(selected.code, 1);
    assert.equal(selected.calls.length, 0);
  }
});

test("unexpected steps cause a failure without deleting anything", async () => {
  const db = fixture();
  await run(["--sync", option], db);
  const mission = db.missions.find(m => m.slug === mathis[0]);
  db.mission_steps.push({ id: "unexpected", mission_id: mission.id, position: 5 });
  const before = structuredClone(db);
  const result = await run(["--sync", option], db);
  assert.equal(result.code, 1);
  assert.match(result.output, /unexpected step positions: 5/);
  assert.deepEqual(db, before);
});
