/**
 * 12 synthetic trajectories; compares unchanged C4 guarded vs V4.9.1 stability.
 * NO database access. Historic V0/C3 comparison remains in the existing
 * scripts/compare-v4-candidate-4.mts; run both locally for a complete view.
 */
import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {calculateKnowledgeRatingV4Candidate4,type Candidate4Attempt} from "../lib/learning/knowledge-rating-v4-candidate-4.ts";
import {CANDIDATE4_GUARDED_CONFIG} from "../lib/learning/knowledge-rating-v4-candidate-4-config.ts";
import {calculateKnowledgeRatingV4Candidate4Stability as stable,C4_V491_STABILITY_POLICY} from "../lib/learning/knowledge-rating-v4-candidate-4-stability.ts";

type BuildOptions={count:number;rate:number;difficulty:1|2|3|4|5;nodeCount?:number;domainCount?:number;repeatItem?:boolean;lessonOnly?:boolean;failAt?:number;dayStep?:number;allCorrect?:boolean};
const DAY=86_400_000;
const ORIGIN=Date.parse("2026-01-01T10:00:00Z");
const domainNames=["Sciences","Histoire","Geographie","Sport","Arts","Economie","Politique"];
const formats=["qcm","true_false","short_answer"] as const;
function make(name:string,o:BuildOptions):Candidate4Attempt[]{
 return Array.from({length:o.count},(_,i)=>{
   const domain=domainNames[i%(o.domainCount??1)];
   const node=Math.floor(i/(o.domainCount??1))%Math.max(1,o.nodeCount??o.count);
   const format=o.repeatItem?"qcm":formats[i%formats.length];
   const context=o.lessonOnly?"lesson":i<(o.domainCount??1)?"initial":i<(o.domainCount??1)+12?"deep_test":i%3===0?"lesson":"review";
   const isCorrect=i===o.failAt?false:o.allCorrect??(((i*37+13)%100)<o.rate*100);
   return {attemptId:`${name}-${i}`,contentReleaseId:"synthetic-v4-9-1",domainId:domain,
    knowledgeNodeId:`${domain}-node-${node}`,interactionId:`${domain}-node-${node}-q-${o.repeatItem?0:i}`,
    sessionId:`${name}-session-${Math.floor(i/3)}`,answeredAt:new Date(ORIGIN+i*(o.dayStep??1)*DAY).toISOString(),
    difficulty:o.difficulty,importance:3,format,optionCount:format==="qcm"?4:undefined,
    context,isCorrect,hintUsed:false,attemptNumber:1};
 });
}
const configs:([string,BuildOptions])[]=[
 ["beginner-regular",{count:30,rate:.8,difficulty:1}],
 ["expert",{count:40,rate:.85,difficulty:4}],
 ["fragile",{count:28,rate:.35,difficulty:2}],
 ["irregular",{count:18,rate:.5,difficulty:2,dayStep:3}],
 ["specialist",{count:45,rate:.85,difficulty:4}],
 ["generalist",{count:49,rate:.7,difficulty:3,domainCount:7,nodeCount:7}],
 ["same-item-repeat",{count:40,rate:1,difficulty:2,nodeCount:1,repeatItem:true,allCorrect:true}],
 ["same-node-variants",{count:30,rate:.8,difficulty:2,nodeCount:3}],
 ["isolated-error",{count:21,rate:1,difficulty:1,allCorrect:true,failAt:20}],
 ["perfect-hard",{count:35,rate:1,difficulty:5,allCorrect:true}],
 ["perfect-easy",{count:35,rate:1,difficulty:1,allCorrect:true}],
 ["lesson-only",{count:25,rate:1,difficulty:2,lessonOnly:true,allCorrect:true}],
];
const round=(n:number|null)=>n===null?null:Math.round(n*100)/100;
const rows=configs.map(([scenario,settings])=>{
 const input=make(scenario,settings);
 const guarded=calculateKnowledgeRatingV4Candidate4(input,CANDIDATE4_GUARDED_CONFIG);
 const result=stable(input);
 const hypotheticPrior400=stable(input,{...CANDIDATE4_GUARDED_CONFIG,initialTheta:400,paramsVersion:"v4-c4-prior400-sensitivity"});
 const d=result.domains.find(x=>x.domainId==="Sciences")!;
 const initial=guarded.domains.find(x=>x.domainId==="Sciences")!;
 const lower=hypotheticPrior400.domains.find(x=>x.domainId==="Sciences")!;
 assert.ok([d.masteryScore,initial.masteryScore,lower.masteryScore].every(v=>Number.isFinite(v)&&v>=0&&v<=1000));
 assert.equal(result.global?.domainCount,guarded.global?.domainCount);
 assert.equal(result.domains.length,guarded.domains.length);
 assert.equal(d.distinctKnowledge,initial.distinctKnowledge);
 assert.equal(d.reliability,initial.reliability);
 const maxAbs=result.trace.reduce((m,t)=>Math.max(m,Math.abs(t.appliedDelta)),0);
 assert.ok(maxAbs<=CANDIDATE4_GUARDED_CONFIG.maxAbsDelta+0.01);
 return {scenario,n:input.length,distinct:d.distinctKnowledge,guarded:round(initial.masteryScore),v491:round(d.masteryScore),prior400:round(lower.masteryScore),reliability:round(d.reliability),maxAbs:round(maxAbs),domains:result.domains.length};
});
function find(name:string){return rows.find(r=>r.scenario===name)!;}
assert.ok(find("same-item-repeat").v491!<find("same-item-repeat").guarded!);
assert.ok(find("perfect-hard").v491!>find("perfect-easy").v491!);
assert.ok(find("lesson-only").v491!<find("perfect-hard").v491!);
assert.equal(rows.length,12);
const doc=[
 "# Eurésia — V4.9.1, 12 scénarios synthétiques",
 "",
 "> Lecture seule, aucun joueur réel. Candidate 4.9.1 = profil EXPÉRIMENTAL, non calibré et non connecté aux parcours joueurs.",
 "> C4 Guarded et V4.9.1 utilisent le même prior 500. La colonne 400 est une sensibilité hypothétique, PAS une recommandation.",
 "",
 "| Scénario | N | Notions distinctes (Sciences) | C4 guarded | V4.9.1 | V4.9.1 prior 400 | Fiabilité | Δ max/réponse |",
 "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
 ...rows.map(r=>`| ${r.scenario} | ${r.n} | ${r.distinct} | ${r.guarded} | ${r.v491} | ${r.prior400} | ${r.reliability} | ${r.maxAbs} |`),
 "",
 `Profil : version ${C4_V491_STABILITY_POLICY.paramsVersion}; nodeRepeatDecay=${C4_V491_STABILITY_POLICY.nodeRepeatDecay}, floor=${C4_V491_STABILITY_POLICY.nodeRepeatFloor}, cap par domaine/session=${C4_V491_STABILITY_POLICY.maxAbsPerDomainSession}.`,
 "",
 "**Réserves** : les difficultés et les réponses sont simulées. Impossible de conclure qu'un prior ou une ancre est calibré. La comparaison avec V0/C3 est assurée séparément par `scripts/compare-v4-candidate-4.mts`.",
 "",
].join("\n");
console.log(doc);
console.log("PASS V4.9.1 12 synthetic scenarios, repeat protection, difficulty gradient, 400 prior sensitivity, stable reliability");
if(process.argv.includes("--write-report")){
 const dest=resolve("reports","v4-c4-stability");mkdirSync(dest,{recursive:true});
 writeFileSync(resolve(dest,"comparaison-12-scenarios.md"),doc);
 writeFileSync(resolve(dest,"comparaison-12-scenarios.json"),JSON.stringify({synthetic:true,version:C4_V491_STABILITY_POLICY.paramsVersion,rows},null,2)+"\n");
 console.log(`Rapports créés sous ${dest}`);
}
