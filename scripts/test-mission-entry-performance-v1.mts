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
type Observed = { runs: { id: string; user_id: string; mission_id: string; session_slot_id?: string | null }[] };
type Report = { report: { path: string; auth: number; db: number; observed: Observed }[] };
const before = JSON.parse(readFileSync(join(directory, "before.json"), "utf8")) as Report;
const after = JSON.parse(readFileSync(join(directory, "after.json"), "utf8")) as Report;
assert.deepEqual(after.report.map(row => row.path), before.report.map(row => row.path));
// RC1 changes opaque standalone run IDs to arbitrate concurrent starts via PK.
// Compare every business fact and all references under a bijective run-ID map.
function canonicalRunIds(observed: Observed) {
  const ids = new Map(observed.runs.map((run, index) => [run.id, `run:${index}:${run.user_id}:${run.mission_id}:${run.session_slot_id ?? "standalone"}`]));
  return JSON.parse(JSON.stringify(observed, (_key, value) => typeof value === "string" ? ids.get(value) ?? value : value));
}
for (const [index, row] of after.report.entries()) {
  assert.deepEqual(canonicalRunIds(row.observed), canonicalRunIds(before.report[index].observed), `${row.path}: identical selected Mission, validated/ordered client Steps, restored position, run ownership, persisted Session and slots`);
  assert.ok(row.auth <= before.report[index].auth, `${row.path}: no additional auth validations against HEAD`);
  const ownershipRead = row.path === "knowledge-new" ? 1 : 0;
  assert.ok(row.db <= before.report[index].db + ownershipRead, `${row.path}: only one standalone predecessor read allowed for RC1 idempotence`);
}
console.log("PASS Mission performance regression: five new/resume paths preserve business payloads and references; no additional auth, one predecessor read only for new standalone run idempotence");
