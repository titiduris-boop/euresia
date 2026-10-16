import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {
  inspectHistoricalMissionV494,
  summarizeHistoricalInspectionsV494,
  type MissionForHistoryV494,
  type HistoricalRatingRowV494,
} from "../lib/admin/scoring-history-v4-9-4.ts";
import {
  assessProposedSnapshotPairV494,
  type ProposedSnapshotV494,
} from "../lib/admin/scoring-snapshot-contract-v4-9-4.ts";

const userId = "userA";
const missionRunId = "runA";
const start = "2026-10-16T10:00:00Z";
const done = "2026-10-16T10:04:00Z";
const saved = "2026-10-16T10:04:01Z";
const run: MissionForHistoryV494 = {
  id: missionRunId, userId, missionId: "missionA", status: "completed",
  startedAt: start, completedAt: done, correctAnswers: 2, totalAnswers: 3,
  contentReleaseId: "release-v3",
};
const global: HistoricalRatingRowV494 = {
  id: "snapGlobal", userId, ratingScope: "global", domainId: null,
  rating: 531, confidence: 0.37, evidenceCount: 22,
  estimateStatus: "initial_estimate", modelVersion: "v0.1",
  sourceMissionRunId: missionRunId, sourceDiagnosticRunId: null, createdAt: saved,
};
const science: HistoricalRatingRowV494 = {
  ...global, id: "snapScience", ratingScope: "domain", domainId: "science", rating: 650,
};
const history: HistoricalRatingRowV494 = {
  ...global, id: "snapHistory", ratingScope: "domain", domainId: "history", rating: 410,
};
const valid = [global, science, history];
const pass = inspectHistoricalMissionV494(run, valid);
assert.equal(pass.status, "post_recorded");
assert.equal(pass.modelVersion, "v0.1");
assert.equal(pass.globalAfter?.rating, 531);
assert.equal(pass.domainsAfter.length, 2);
assert.equal(pass.historicalDelta, null, "no fabricated old-before historical delta");
assert.equal(pass.before, null, "no reconstructed old-before snapshot");
assert.equal(pass.historicallyComparable, false);
assert.deepEqual(inspectHistoricalMissionV494(run, [history, global, science]), pass, "stable sort");
assert.equal(inspectHistoricalMissionV494(run, []).status, "missing");
assert.equal(inspectHistoricalMissionV494(run, [global]).status, "post_incomplete");
assert.equal(inspectHistoricalMissionV494(run, [science]).status, "post_incomplete");
for (const [label, fixture] of [
  ["cross-player", [{...science, userId: "otherPlayer"}]],
  ["wrong-source", [{...science, sourceMissionRunId: "anotherRun"}]],
  ["diagnostic-in-mission", [{...science, sourceDiagnosticRunId: "diagnostic"}]],
  ["past-mission", [{...science, createdAt: "2026-10-16T09:59:00Z"}]],
  ["invalid-number", [{...science, rating: 1050}]],
  ["invalid-confidence", [{...science, confidence: -0.01}]],
  ["negative-evidence", [{...science, evidenceCount: -1}]],
  ["unknown-scope", [{...science, ratingScope: "misc" as "domain"}]],
  ["unsupported-model", [{...science, modelVersion: "v4-candidate-4"}]],
] as const) {
  assert.equal(inspectHistoricalMissionV494(run, fixture).status, "integrity_error", label);
}
assert.equal(inspectHistoricalMissionV494({...run,status:"in_progress"}, valid).status, "integrity_error");
assert.equal(inspectHistoricalMissionV494({...run,completedAt:null}, valid).status, "integrity_error");
assert.equal(inspectHistoricalMissionV494({...run,completedAt:start}, valid).status, "post_recorded");
assert.equal(inspectHistoricalMissionV494(run, [...valid, {...science,id:"duplicate"}]).status,"integrity_error");
assert.equal(inspectHistoricalMissionV494(run, [...valid, {...science,id:"mixed",domainId:"arts",modelVersion:"v4"}]).status,"integrity_error");
assert.equal(inspectHistoricalMissionV494(run, [{...global,rating:0,confidence:0}, science]).status,"post_recorded","real zero allowed");
const summary = summarizeHistoricalInspectionsV494([pass,inspectHistoricalMissionV494(run,[])]);
assert.deepEqual(summary,{inspected:2,postRecorded:1,postIncomplete:0,missing:1,integrityErrors:0,verifiedBeforeAfter:0});

const before: ProposedSnapshotV494 = {
  schemaVersion: "v4.9.4-proposal-1", kind: "synthetic_fixture", boundary: "before_first_answer",
  userId, missionRunId, modelVersion: "v4-candidate-4-stability", configFingerprint: "cfg-v4",
  evidenceFingerprint: "proofA", capturedAt: start, globalRating: 500,
};
const after: ProposedSnapshotV494 = {
  ...before, boundary: "after_last_authoritative_answer", evidenceFingerprint: "proofB",
  capturedAt: done, globalRating: 530,
};
const pair = assessProposedSnapshotPairV494(before,after);
assert.equal(pair.structurallyComparable,true);
assert.equal(pair.syntheticExampleDelta,30);
assert.equal(pair.historicalDelta,null);
assert.equal(pair.historicallyAttested,false);
assert.equal(assessProposedSnapshotPairV494(null,after).structurallyComparable,false);
assert.equal(assessProposedSnapshotPairV494(before,{...after,userId:"otherPlayer"}).structurallyComparable,false);
assert.equal(assessProposedSnapshotPairV494(before,{...after,modelVersion:"v0.1"}).structurallyComparable,false);
assert.equal(assessProposedSnapshotPairV494(before,{...after,configFingerprint:"other"}).structurallyComparable,false);
assert.equal(assessProposedSnapshotPairV494(before,{...after,capturedAt:"2026-10-16T09:00:00Z"}).structurallyComparable,false);
assert.equal(assessProposedSnapshotPairV494(before,{...after,globalRating:null}).structurallyComparable,false);
const claimedPersisted = assessProposedSnapshotPairV494({...before,kind:"future_persisted_contract"},{...after,kind:"future_persisted_contract"});
assert.equal(claimedPersisted.structurallyComparable,true);
assert.equal(claimedPersisted.historicalDelta,null,"a JSON claim is not an authenticated transaction receipt");
assert.equal(claimedPersisted.syntheticExampleDelta,null);

const loader = readFileSync("lib/admin/scoring-history-loader-v4-9-4.ts", "utf8");
const page = readFileSync("app/admin/v4-lab/history/page.tsx", "utf8");
assert.ok(loader.indexOf("await requireAdminV1()") !== -1 && loader.indexOf("await requireAdminV1()") < loader.indexOf("createAdminClient()"),"admin guard must precede privileged client");
assert.match(loader,/\.eq\("status", "completed"\)/);
assert.match(loader,/\.limit\(MAX_MISSIONS\)/);
assert.match(loader,/MAX_HISTORY_ROWS/);
assert.doesNotMatch(loader + page,/\.(?:insert|update|upsert|delete|rpc)\s*\(/,"read-only transport");
assert.doesNotMatch(page,/force-dynamic|SUPABASE_SECRET_KEY|NEXT_PUBLIC_SUPABASE/);
assert.match(page,/Suspense/);
assert.match(page,/Non reconstituable/);
assert.match(page,/loadAdminHistoryV494/);
console.log("PASS V4.9.4: post-only integrity, zero/missing/mixed/duplicate/foreign-source guards, synthetic pair contract, server admin gate, bounded read-only queries, no fabricated historical delta.");
