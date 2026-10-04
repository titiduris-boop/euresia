// Compare the existing handlers against HEAD through the same offline transport.
// No business assertion is relaxed: selected Missions, Steps, scopes and run facts match.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const directory = mkdtempSync(join(tmpdir(), "euresia-mission-regression-"));
for (const baseline of [true, false]) {
  execFileSync(process.execPath, ["scripts/measure-mission-entry-v1.mts", join(directory, baseline ? "before.json" : "after.json"), ...(baseline ? ["--baseline"] : [])], {
    env: { ...process.env, MISSION_MEASURE_DB_MS: "0", MISSION_MEASURE_AUTH_MS: "0" }, stdio: "pipe",
  });
}
type Report = { report: { path: string; auth: number; db: number; observed: unknown }[] };
const before = JSON.parse(readFileSync(join(directory, "before.json"), "utf8")) as Report;
const after = JSON.parse(readFileSync(join(directory, "after.json"), "utf8")) as Report;
assert.deepEqual(after.report.map(row => row.path), before.report.map(row => row.path));
for (const [index, row] of after.report.entries()) {
  assert.deepEqual(row.observed, before.report[index].observed, `${row.path}: identical selected Mission, validated/ordered client Steps, restored position, run ownership, persisted Session and slots`);
  assert.ok(row.auth < before.report[index].auth, `${row.path}: fewer repeated auth validations`);
  assert.ok(row.db < before.report[index].db, `${row.path}: fewer duplicate player reads`);
}
console.log("PASS Mission performance regression: five new/resume paths preserve exact payloads, selected Missions and persisted run/session facts against HEAD; fewer auth/DB reads");
