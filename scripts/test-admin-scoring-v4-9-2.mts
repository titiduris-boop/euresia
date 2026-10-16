/** Read-only synthetic and security contract for the new V4.9.2 admin page. */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, resolve} from "node:path";
import {buildScoringLabV492} from "../lib/admin/scoring-comparison-v4-9-2.ts";
import type {ModelIdV492, StageV492} from "../lib/admin/scoring-comparison-v4-9-2.ts";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const lab = buildScoringLabV492();
const labAgain = buildScoringLabV492();
assert.deepEqual(lab,labAgain,"Synthetic snapshots must be deterministic");
assert.equal(lab.dataSource,"synthetic-only");
assert.equal(lab.scenarios.length,12);
const modelIds: ModelIdV492[] = ["v01","c3","c4","v491"];
for (const s of lab.scenarios) {
  assert.ok(s.stages.length > 2,s.id);
  assert.equal(s.stages[0].totalAnswers,0,s.id);
  assert.equal(s.stages[0].mission,null,s.id);
  assert.equal(s.stages.at(-1)?.totalAnswers,s.totalAnswers,s.id);
  for (let i=0;i<s.stages.length;i++) {
    const stage:StageV492 = s.stages[i];
    assert.equal(stage.index,i,s.id);
    assert.ok(stage.distinctKnowledge <= stage.totalAnswers,s.id);
    if (i > 0) {
      assert.ok(stage.mission,s.id);
      assert.ok(stage.mission.total>=1 && stage.mission.total<=3,s.id);
      assert.equal(stage.mission.total,stage.totalAnswers-s.stages[i-1].totalAnswers,s.id);
      assert.equal(stage.mission.newNodes+stage.mission.repeatedNodes,stage.mission.total,s.id);
    }
    for (const model of modelIds) {
      const frame = stage.models[model];
      const everyMetric = [frame.global,...Object.values(frame.domains)];
      for (const metric of everyMetric) {
        if (!metric) continue;
        assert.ok(Number.isFinite(metric.score) && metric.score>=0 && metric.score<=1000,`${s.id}:${model}:score`);
        assert.ok(Number.isFinite(metric.reliability) && metric.reliability>=0 && metric.reliability<=1,`${s.id}:${model}:reliability`);
      }
      assert.ok(frame.coveredDomains<=7,s.id);
      assert.equal(frame.coveredDomains,Object.keys(frame.domains).length,`${s.id}:${model}:coverage`);
    }
    if (i>0) {
      const before=s.stages[i-1];
      // V4.9.1 explicitly caps each observed domain to 45 absolute points
      // per synthetic session, including when this is the first observation.
      for (const [domain,next] of Object.entries(stage.models.v491.domains)) {
        const earlier = before.models.v491.domains[domain]?.score ?? 500;
        assert.ok(Math.abs(next.score-earlier)<=45.02,`${s.id}:${domain}:session-cap`);
      }
    }
  }
  assert.equal(s.stages[0].models.c3.global,null,"No invented C3 prior with no evidence");
  assert.equal(s.stages[0].models.v491.global,null,"No invented C4 prior with no evidence");
}
const specialist = lab.scenarios.find(s=>s.id==="specialist");
const generalist = lab.scenarios.find(s=>s.id==="generalist");
const repeat = lab.scenarios.find(s=>s.id==="same-item-repeat");
assert.ok(specialist && generalist && repeat);
assert.equal(specialist.stages.at(-1)?.models.c3.coveredDomains,1);
assert.equal(specialist.stages.at(-1)?.models.v491.coveredDomains,1);
assert.equal(generalist.stages.at(-1)?.models.c3.coveredDomains,7);
assert.equal(repeat.stages.at(-1)?.distinctKnowledge,1);
assert.ok((repeat.stages.at(-1)?.models.v491.domains.Sciences.score ?? Infinity)<(repeat.stages.at(-1)?.models.c4.domains.Sciences.score ?? -Infinity),"Stability must dampen repeated item score");
assert.ok((repeat.stages.at(-1)?.models.v491.domains.Sciences.reliability ?? 1) < .35,"Repeated item must not establish reliable knowledge");
// Route may be visited only after a server-side admin check, never merely hidden in UI.
const page = readFileSync(resolve(root,"app/admin/v4-lab/scoring/page.tsx"),"utf8");
const guard = page.indexOf("await requireAdminV1()");
const build = page.indexOf("buildScoringLabV492()");
assert.ok(guard >= 0 && build > guard,"Admin guard must precede data construction");
assert.doesNotMatch(page,/export\s+const\s+dynamic\b/,"Next 16 cacheComponents disallows route dynamic export");
assert.match(page,/index: false, follow: false/);
for (const name of ["lib/admin/scoring-comparison-v4-9-2.ts","lib/admin/scoring-scenarios-v4-9-2.ts","components/admin/scoring-lab-v4-9-2.tsx"]) {
  const body = readFileSync(resolve(root,name),"utf8");
  assert.doesNotMatch(body,/from\s+["']@\/lib\/supabase|createAdminClient|SUPABASE_SECRET_KEY|\.from\(["']|\.rpc\(/,"Shadow page must never query a live database");
}
console.log("PASS V4.9.2: 12 synthetic cases, mission-by-mission snapshots, all four models, deterministic replay, owner/admin server gate, no database transport.");
