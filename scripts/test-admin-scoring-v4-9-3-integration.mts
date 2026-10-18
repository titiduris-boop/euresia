/** V4.9.3 integration suite — run in the real local Eurésia repo after --apply. */
import assert from "node:assert/strict";
import {buildScoringLabV492} from "../lib/admin/scoring-comparison-v4-9-2.ts";
import {interpretScoringStageV493} from "../lib/admin/scoring-interpretation-v4-9-3.ts";

const data=buildScoringLabV492();
assert.equal(data.dataSource,"synthetic-only");
assert.equal(data.scenarios.length,12);
for(const scenario of data.scenarios){
  const previous=structuredClone(scenario);
  for(const stage of scenario.stages){
    const global=interpretScoringStageV493(scenario,stage);
    assert.equal(global.observedDomains,stage.models.c3.coveredDomains,scenario.id);
    assert.ok(global.distinctRatio>=0&&global.distinctRatio<=1,scenario.id);
    assert.equal(global.repeatedAnswers,stage.totalAnswers-stage.distinctKnowledge,scenario.id);
    assert.equal(global.comparisonAllowed,false,scenario.id);
    assert.equal(global.figuresStatisticallyCalibrated,false,scenario.id);
    for(const domain of scenario.domains){
      const specific=interpretScoringStageV493(scenario,stage,domain);
      assert.equal(specific.selectedDomain,domain);
      if(!stage.models.c3.domains[domain])assert.equal(specific.scope,"domaine_non_observe");
    }
  }
  assert.deepEqual(scenario,previous,`No mutations: ${scenario.id}`);
}
const specialist=data.scenarios.find(x=>x.id==="specialist");
const repeats=data.scenarios.find(x=>x.id==="same-item-repeat");
const generalist=data.scenarios.find(x=>x.id==="generalist");
assert.ok(specialist&&repeats&&generalist);
const last=(s:typeof specialist)=>s.stages[s.stages.length-1];
assert.equal(interpretScoringStageV493(specialist,last(specialist)).status,"domaine_unique");
assert.equal(interpretScoringStageV493(repeats,last(repeats)).status,"repetitif");
assert.equal(interpretScoringStageV493(generalist,last(generalist)).observedDomains,7);
console.log("PASS V4.9.3 integration: 12 actual V4.9.2 scenarios, every stage and domain, deterministic/immutable comparisons");
