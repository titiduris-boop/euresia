/**
 * Local-only comparison with ACTUAL legacy V0.1 and Candidate 3 source files.
 * All profiles are SYNTHETIC. Never imports a DB connector or writes production.
 * No artificial conversion between the 500 Elo prior and 300 V0 prior.
 */
import assert from "node:assert/strict";
import {writeFileSync, mkdirSync} from "node:fs";
import {resolve} from "node:path";
import {rebuildKnowledgeStateV0, type LearningAttemptV0} from "../lib/learning/mastery-v0.ts";
import {calculateKnowledgeRatingV0, type KnowledgeRatingEvidence} from "../lib/learning/knowledge-rating-v0.ts";
import {calculateKnowledgeRatingV4Candidate3} from "../lib/learning/knowledge-rating-v4-candidate-3.ts";
import {calculateKnowledgeRatingV4Candidate4, type Candidate4Attempt} from "../lib/learning/knowledge-rating-v4-candidate-4.ts";
import {CANDIDATE4_GUARDED_CONFIG, CANDIDATE4_SPEC_CONFIG} from "../lib/learning/knowledge-rating-v4-candidate-4-config.ts";

type Scenario = {name:string; note:string; attempts:Candidate4Attempt[]};
const DATE0=Date.parse("2026-01-01T10:00:00Z");
const domains=["Sciences","Histoire","Geographie","Sport","Arts","Economie","Politique"];
const fmt = ["qcm","true_false","short_answer"] as const;
function createScenario(name:string,note:string, settings:{count:number;rate:number;difficulty:1|2|3|4|5;nodeCount?:number;domainCount?:number;repeatItem?:boolean;lessonOnly?:boolean;isolateFailureAt?:number;dayStep?:number;allCorrect?:boolean}):Scenario {
 const count=settings.count;
 const nodeCount=settings.nodeCount??count;
 const domainCount=settings.domainCount??1;
 const attempts=Array.from({length:count},(_,i):Candidate4Attempt=>{
   const domain=domains[i%domainCount];
   const node=Math.floor(i/domainCount)%Math.max(1,nodeCount);
   const date=new Date(DATE0+i*(settings.dayStep??1)*86_400_000);
   const f=settings.repeatItem?"qcm":fmt[i%fmt.length];
   const context=settings.lessonOnly?"lesson":i<domainCount?"initial":i<domainCount+12?"deep_test":(i%3===0?"lesson":"review");
   const correct=settings.allCorrect??(((i*37+13)%100)<settings.rate*100);
   return {attemptId:`${name}-attempt-${String(i).padStart(4,"0")}`,contentReleaseId:"synthetic-v4-c4-v1",domainId:domain,knowledgeNodeId:`${domain}-node-${node}`,
     interactionId:`${domain}-node-${node}-q-${settings.repeatItem?0:i}`, sessionId:`${name}-session-${Math.floor(i/3)}`,
     answeredAt:date.toISOString(),difficulty:settings.difficulty,importance:3,format:f,optionCount:f==="qcm"?4:undefined,
     context,isCorrect:i===settings.isolateFailureAt?false:correct,hintUsed:false,attemptNumber:1};
 });
 return {name,note,attempts};
}
const scenarios:Scenario[]=[
 createScenario("beginner-regular","30 distinct easy attempts, approx. 80% success",{count:30,rate:.8,difficulty:1}),
 createScenario("expert","40 distinct difficult attempts, approx. 85% success",{count:40,rate:.85,difficulty:4}),
 createScenario("fragile","28 distinct medium-easy attempts, approx. 35% success",{count:28,rate:.35,difficulty:2}),
 createScenario("irregular","18 attempts across 54 days, approx. 50% success",{count:18,rate:.5,difficulty:2,dayStep:3}),
 createScenario("specialist","45 strong science attempts, six other domains unknown",{count:45,rate:.85,difficulty:4}),
 createScenario("generalist","49 attempts spread across 7 domains",{count:49,rate:.7,difficulty:3,domainCount:7,nodeCount:7}),
 createScenario("same-item-repeat","40 repeats of the same question and node",{count:40,rate:1,difficulty:2,nodeCount:1,repeatItem:true,allCorrect:true}),
 createScenario("same-node-variants","30 attempts on only 3 distinct knowledge nodes",{count:30,rate:.8,difficulty:2,nodeCount:3}),
 createScenario("isolated-error","20 correct easy answers then one wrong answer",{count:21,rate:1,difficulty:1,allCorrect:true,isolateFailureAt:20}),
 createScenario("perfect-hard","35 hard answers, all correct",{count:35,rate:1,difficulty:5,allCorrect:true}),
 createScenario("perfect-easy","35 easy answers, all correct",{count:35,rate:1,difficulty:1,allCorrect:true}),
 createScenario("lesson-only","25 successes directly after lesson",{count:25,rate:1,difficulty:2,lessonOnly:true,allCorrect:true}),
];

function legacyEvidence(attempts:readonly Candidate4Attempt[]):KnowledgeRatingEvidence[] {
  const grouped=new Map<string,{domainId:string;nodeId:string;attempts:LearningAttemptV0[];difficulty:number}>();
  for(const a of attempts){
   const key=JSON.stringify([a.domainId,a.knowledgeNodeId]);
   const entry=grouped.get(key)??{domainId:a.domainId,nodeId:a.knowledgeNodeId,attempts:[],difficulty:a.difficulty};
   entry.attempts.push({interactionId:a.interactionId,interactionType:a.format,interactionDifficulty:a.difficulty,
     isCorrect:a.isCorrect,hintUsed:a.hintUsed??false,attemptNumber:a.attemptNumber??1,createdAt:a.answeredAt});
   grouped.set(key,entry);
  }
  return [...grouped.values()].flatMap(x=>{
    const result=rebuildKnowledgeStateV0(x.attempts);
    return result?[{domainId:x.domainId,knowledgeNodeId:x.nodeId,mastery:result.mastery,confidence:result.confidence,
      baseDifficulty:x.difficulty,importance:3}]:[];
  });
}
const r2=(n:number|null)=>n===null?null:Math.round(n*100)/100;
const maxAbs=(r:ReturnType<typeof calculateKnowledgeRatingV4Candidate4>)=>r.trace.reduce((s,t)=>Math.max(s,Math.abs(t.appliedDelta)),0);
function compare(s:Scenario){
 const evidence=legacyEvidence(s.attempts);
 const v0=calculateKnowledgeRatingV0({evidence});
 const c3=calculateKnowledgeRatingV4Candidate3(evidence);
 const c4=calculateKnowledgeRatingV4Candidate4(s.attempts,CANDIDATE4_SPEC_CONFIG);
 const guarded=calculateKnowledgeRatingV4Candidate4(s.attempts,CANDIDATE4_GUARDED_CONFIG);
 const domain="Sciences";
 const legacy=v0.domains.find(x=>x.domainId===domain);
 const c3domain=c3.domains.find(x=>x.domainId===domain);
 const c4domain=c4.domains.find(x=>x.domainId===domain);
 const c4guarded=guarded.domains.find(x=>x.domainId===domain);
 assert.ok(c4domain && c4guarded && c3domain && legacy, `${s.name}: science is present`);
 assert.equal(c4.global?.domainCount,c3.global?.domainCount,`${s.name}: same domain coverage`);
 assert.ok(c4.global!.masteryScore>=0&&guarded.global!.masteryScore<=1000);
 assert.equal(c4.trace.filter(t=>t.status==="scored").length,guarded.trace.filter(t=>t.status==="scored").length);
 return {
   scenario:s.name, note:s.note, attempts:s.attempts.length, distinctKnowledge:evidence.length,
   v0Science:r2(legacy.rating), c3Science:r2(c3domain.masteryScore),
   c4SpecScience:r2(c4domain.masteryScore), c4GuardedScience:r2(c4guarded.masteryScore),
   c4SpecMaxAbsPerAnswer:r2(maxAbs(c4)), c4GuardedMaxAbsPerAnswer:r2(maxAbs(guarded)),
   c3ScienceReliability:r2(c3domain.reliability), c4GuardedScienceReliability:r2(c4guarded.reliability),
   c3Global:r2(c3.global?.masteryScore??null), c4GuardedGlobal:r2(guarded.global?.masteryScore??null),
   breadth:c4.global?.breadth??null, globalStatus:c4.global?.status??null,
   skippedDuplicateEvents:guarded.trace.filter(t=>t.status!=="scored").length,
 };
}
const output=scenarios.map(compare);
const repeated=output.find(s=>s.scenario==="same-item-repeat")!;
const hard=output.find(s=>s.scenario==="perfect-hard")!;
const easy=output.find(s=>s.scenario==="perfect-easy")!;
assert.ok(hard.c4SpecScience!>easy.c4SpecScience!,"hard questions must provide more challenge signal on a perfect trajectory");
assert.ok(repeated.c4GuardedScience!<repeated.c4SpecScience!,"guard against repeated identical items");
assert.ok(repeated.c4GuardedScienceReliability!<.25,"farming does not create independent evidence");
assert.ok(output.every(s=>s.c4GuardedMaxAbsPerAnswer!<=CANDIDATE4_GUARDED_CONFIG.maxAbsDelta));
const headers=["Scenario","N","V0.1","C3","C4 spec","C4 guarded","Max spec","Max guarded","Coverage"];
const rows=output.map(s=>[s.scenario,String(s.attempts),String(s.v0Science),String(s.c3Science),String(s.c4SpecScience),String(s.c4GuardedScience),String(s.c4SpecMaxAbsPerAnswer),String(s.c4GuardedMaxAbsPerAnswer),String(s.breadth)]);
const markdown=[
 "# Euresia Candidate 4 - SYNTHETIC model comparison",
 "",
 "> Shadow only: no real player data, no database writes, no XP changes.",
 "> V0.1 and C3 rebuild the existing knowledge state from the same generated answers.",
 "> Candidate 4 estimates response ability directly from these generated answers.",
 "> Different scales/priors (V0 prior=300 vs C4 prior=500): compare patterns, not numeric ranks.",
 "> Question difficulty and correctness are synthetic, NOT calibrated against real players.",
 "",
 `| ${headers.join(" | ")} |`,
 `| ${headers.map(()=>"---").join(" | ")} |`,
 ...rows.map(row=>`| ${row.join(" | ")} |`),
 "", "## Further gates before rollout", "",
 "- Calibrate difficulty anchors and format success probabilities with validated datasets.",
 "- Evaluate stability and reliability against truly independent observed knowledge.",
 "- Provide immutable context, version, optionCount, and release IDs for exact replay.",
 "- Validate abuse controls and question quality; none of this deploys anything.",
 "",
].join("\n");
console.log(markdown);
console.log("PASS Candidate 4 comparison: full source V0.1/mastery/C3, 12 shared synthetic scenarios, deterministic checks");
if(process.argv.includes("--write-report")){
 const dest=resolve("reports","v4-candidate4");
 mkdirSync(dest,{recursive:true});
 writeFileSync(resolve(dest,"comparison.md"),markdown);
 writeFileSync(resolve(dest,"comparison.json"),JSON.stringify({configuration:[CANDIDATE4_SPEC_CONFIG,CANDIDATE4_GUARDED_CONFIG].map(x=>x.paramsVersion),synthetic:true,rows:output},null,2)+"\n");
 console.log(`Reports written under ${dest}`);
}
