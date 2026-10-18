import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {interpretScoringStageV493} from "../lib/admin/scoring-interpretation-v4-9-3.ts";
import type {ModelIdV492,StageV492} from "../lib/admin/scoring-comparison-v4-9-2.ts";

function fakeStage(totalAnswers:number,distinctKnowledge:number,domains:readonly string[],repeats=0):StageV492 {
  const values=Object.fromEntries(domains.map(d=>[d,{score:620,reliability:.14,status:"partial"}]));
  const ids:ModelIdV492[]=["v01","c3","c4","v491"];
  const models=Object.fromEntries(ids.map(id=>[id,{
    global:domains.length?{score:600,reliability:.14,status:"partial"}:null,
    domains:values,coveredDomains:domains.length,version:id,
  }]));
  return {index:1,totalAnswers,distinctKnowledge,models:models as StageV492["models"],mission:{
    correct:1,total:1,newNodes:repeats?0:1,repeatedNodes:repeats?1:0,
    repeatsIgnored:0,cappedBySession:0,summary:"",explanation:"",nextStep:"",formats:[],
  }};
}
const scene={domains:["Sciences","Histoire","Sport"]};
const none=interpretScoringStageV493(scene,fakeStage(0,0,[]));
assert.equal(none.status,"non_observe");
assert.equal(none.coverageRatio,0);
assert.equal(none.distinctRatio,0);
const repeatStage=fakeStage(40,1,["Sciences"],1);
const repeat=interpretScoringStageV493(scene,repeatStage);
assert.equal(repeat.status,"repetitif");
assert.equal(repeat.observedDomains,1);
assert.equal(repeat.repeatedAnswers,39);
assert.equal(repeat.distinctKnowledge,1);
assert.equal(repeat.missionRepeatedKnowledge,1);
assert.ok(repeat.distinctRatio<.03);
const specialist=interpretScoringStageV493(scene,fakeStage(45,45,["Sciences"]));
assert.equal(specialist.status,"domaine_unique");
assert.equal(specialist.observedDomains,1);
assert.equal(specialist.expectedDomains,7);
assert.equal(specialist.coverageRatio,1/7);
assert.equal(specialist.comparisonAllowed,false);
assert.equal(specialist.figuresStatisticallyCalibrated,false);
const generalist=interpretScoringStageV493({domains:["Sciences","Histoire","Sport","Arts","Politique","Economie","Geographie"]},
  fakeStage(49,49,["Sciences","Histoire","Sport","Arts","Politique","Economie","Geographie"]));
assert.equal(generalist.status,"observation_diversifiee");
assert.equal(generalist.observedDomains,7);
const partial=interpretScoringStageV493(scene,fakeStage(20,20,["Sciences","Histoire"]));
assert.equal(partial.status,"couverture_partielle");
const lowCount=interpretScoringStageV493(scene,fakeStage(5,5,["Sciences","Histoire"]));
assert.equal(lowCount.status,"echantillon_limite");
const unobserved=interpretScoringStageV493(scene,fakeStage(10,10,["Sciences"]),"Sport");
assert.equal(unobserved.status,"non_observe");
assert.equal(unobserved.scope,"domaine_non_observe");
assert.throws(()=>interpretScoringStageV493(scene,fakeStage(2,1,["Sciences"]),"Unknown"),/Unknown/);
assert.throws(()=>interpretScoringStageV493(scene,fakeStage(1,2,["Sciences"])),/Inconsistent/);
assert.throws(()=>interpretScoringStageV493(scene,fakeStage(1,1,["Sciences"]),"global",0),/Invalid expected/);
const mismatch=fakeStage(3,3,["Sciences"]);
const changed={...mismatch,models:{...mismatch.models,c4:{...mismatch.models.c4,coveredDomains:0}}};
assert.throws(()=>interpretScoringStageV493(scene,changed),/Mismatched/);
const before=structuredClone(repeatStage);
assert.deepEqual(interpretScoringStageV493(scene,repeatStage),repeat);
assert.deepEqual(repeatStage,before,"Pure interpretation must not mutate input snapshots");
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const page=readFileSync(resolve(root,"app/admin/v4-lab/scoring/page.tsx"),"utf8");
const guard=page.indexOf("await requireAdminV1()");
const build=page.indexOf("buildScoringLabV492()");
assert.ok(guard>=0&&guard<build,"Admin check must execute before any synthetic data construction");
assert.doesNotMatch(page,/export\s+const\s+dynamic\b/,"Next16 cacheComponents route dynamic flag must be absent");
const component=readFileSync(resolve(root,"components/admin/scoring-lab-v4-9-2.tsx"),"utf8");
assert.match(component,/ScoringInterpretationV493/);
assert.match(component,/stage=\{current\} scope=\{scope\}/);
assert.match(component,/Indice interne du mod/);
assert.match(component,/strokeDasharray=\{m\.id === "v491"/);
assert.doesNotMatch(component,/&nearr;/);
const oldTest=readFileSync(resolve(root,"scripts/test-admin-scoring-v4-9-2.mts"),"utf8");
assert.match(oldTest,/cacheComponents disallows route dynamic export/);
for (const filename of [
 "lib/admin/scoring-interpretation-v4-9-3.ts",
 "components/admin/scoring-interpretation-v4-9-3.tsx",
 "scripts/install-scoring-interpretation-v4-9-3.mjs",
]) {
 const source=readFileSync(resolve(root,filename),"utf8");
 assert.doesNotMatch(source,/createAdminClient|SUPABASE_SECRET_KEY|\.rpc\(|\.from\(["']|fetch\(/,"Interpretation must stay disconnected from database/network");
}
console.log("PASS V4.9.3: coverage, repetitions, domain isolation, conservative labels, no fabricated certainty, read-only + Next16 compatible route guard");
