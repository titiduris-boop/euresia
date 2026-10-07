import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { getEuresiaChallengeDateV1 } from "../lib/daily-challenge/daily-challenge-date-v1.ts";
import { calculateMissionGameplayV2, summarizeExpressGameplayV2 } from "../lib/gamification/mission-gameplay-v2.ts";

type Interaction = { slug:string; type:string; prompt:string; options?:{id:string;text:string}[]; solution:Record<string,unknown>; correction?:string };
type Node = { slug:string; domain:string; interactions:Interaction[]; editorial_review?:{status:string} };
const migration=readFileSync("supabase/migrations/20261007120000_daily_challenge_v1.sql","utf8");
const hash=(value:string)=>createHash("sha256").update(value).digest("hex");
const nodes:Node[]=[];
function scan(dir:string){for(const entry of readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())scan(file);else if(file.endsWith(".json")){const parsed=JSON.parse(readFileSync(file,"utf8")) as Node;if(Array.isArray(parsed.interactions))nodes.push(parsed)}}}
scan("content/nodes");
const domains=["Arts & Culture","Économie","Géographie","Histoire","Politique & Institutions","Sciences","Sport"];
const targets={QCM:3,TRUE_FALSE:2,SHORT_ANSWER:2} as const;
function candidates(domain:string,type:keyof typeof targets){return nodes.filter(n=>n.domain===domain&&n.editorial_review?.status==="approved").flatMap(n=>n.interactions.filter(i=>i.type===type).map(i=>({node:n,interaction:i}))).filter(({interaction:i})=>type==="QCM"?Array.isArray(i.options)&&typeof i.solution.correct_option_id==="string"&&i.options.some(o=>o.id===i.solution.correct_option_id):type==="TRUE_FALSE"?typeof i.solution.correct==="boolean":Array.isArray(i.solution.accepted_answers)&&i.solution.accepted_answers.length>0)}
function generate(date:string){
 const orderedDomains=[...domains].sort((a,b)=>hash(`${date}:${a}`).localeCompare(hash(`${date}:${b}`)));
 const picks:{domain:string;node:Node;interaction:Interaction}[]=[];
 function search(index:number,counts:Record<keyof typeof targets,number>,used:Set<string>):boolean{
  if(index===orderedDomains.length)return counts.QCM===3&&counts.TRUE_FALSE===2&&counts.SHORT_ANSWER===2;
  const domain=orderedDomains[index];
  const types=(Object.keys(targets) as (keyof typeof targets)[]).sort((a,b)=>hash(`${date}:${domain}:${a}`).localeCompare(hash(`${date}:${domain}:${b}`)));
  for(const type of types){if(counts[type]>=targets[type])continue;
   const rows=candidates(domain,type).sort((a,b)=>hash(`${date}:${a.interaction.slug}:${a.node.slug}`).localeCompare(hash(`${date}:${b.interaction.slug}:${b.node.slug}`)));
   for(const row of rows){if(used.has(row.node.slug))continue;used.add(row.node.slug);counts[type]++;picks.push({domain,node:row.node,interaction:row.interaction});if(search(index+1,counts,used))return true;picks.pop();counts[type]--;used.delete(row.node.slug)}
  }return false;
 }
 const found=search(0,{QCM:0,TRUE_FALSE:0,SHORT_ANSWER:0},new Set());
 if(!found)throw new Error(`No valid 7-domain interaction assignment with 3 QCM, 2 TRUE_FALSE and 2 SHORT_ANSWER exists for challenge date ${date}`);
 return picks.map(({domain,node,interaction})=>({domain,nodeId:node.slug,interactionId:interaction.slug,type:interaction.type,prompt:interaction.prompt,public:interaction.type==="QCM"?{options:interaction.options!.map(o=>({id:o.id,label:o.text}))}:{},private:{solution:interaction.solution,explanation:interaction.correction??null}}));
}
for(const instant of [
 ["2026-10-06T21:59:59Z","2026-10-06"],["2026-10-06T22:00:01Z","2026-10-07"],
 ["2026-10-07T21:59:59Z","2026-10-07"],["2026-10-07T22:00:01Z","2026-10-08"],
 ["2026-12-31T22:59:59Z","2026-12-31"],["2026-12-31T23:00:01Z","2027-01-01"],
 ["2026-03-29T00:59:59Z","2026-03-29"],["2026-03-29T01:00:01Z","2026-03-29"],
 ["2026-10-25T00:59:59Z","2026-10-25"],["2026-10-25T01:00:01Z","2026-10-25"]
] as const)assert.equal(getEuresiaChallengeDateV1(new Date(instant[0])),instant[1],instant[0]);
assert.match(migration,/resolve_daily_challenge_selection_v1/);
assert.match(migration,/No valid 7-domain interaction assignment with 3 QCM, 2 TRUE_FALSE and 2 SHORT_ANSWER/);
assert.match(migration,/pg_advisory_xact_lock\(hashtextextended\('daily-challenge-v1:'/);
assert.match(migration,/unique\(challenge_id,position\)/);
assert.match(migration,/unique\(challenge_id,knowledge_node_id\)/);
assert.match(migration,/public\.ensure_daily_challenge_v1\(date\) to service_role/);
assert.match(migration,/revoke all on public\.daily_challenges_v1.*from public,anon,authenticated,service_role/s);
for(const date of ["2026-10-07","2026-10-08","2026-10-09","2026-11-01","2027-01-01"]){
 const result=generate(date),again=generate(date);assert.deepEqual(result,again,`deterministic snapshot ${date}`);
 assert.equal(result.length,7);assert.equal(new Set(result.map(q=>q.domain)).size,7);assert.equal(new Set(result.map(q=>q.nodeId)).size,7);assert.equal(new Set(result.map(q=>q.interactionId)).size,7);
 assert.deepEqual(result.reduce((counts,q)=>({...counts,[q.type]:counts[q.type as keyof typeof targets]+1}),{QCM:0,TRUE_FALSE:0,SHORT_ANSWER:0}),targets);
 for(const q of result){assert.equal("solution" in q.public,false);assert.equal("explanation" in q.public,false)}
}
const bits=[true,true,true,false,true,true,true],score={...calculateMissionGameplayV2(bits),...summarizeExpressGameplayV2(bits)};
assert.deepEqual({score:score.score,accuracy:score.accuracy,bestCombo:score.bestCombo,medal:score.medal,perfect:score.perfect},{score:750,accuracy:86,bestCombo:3,medal:"silver",perfect:false});
assert.match(readFileSync("components/daily-challenge/daily-challenge-player-v1.tsx","utf8"),/Réponse enregistrée/);
assert.match(readFileSync("components/daily-challenge/daily-challenge-result-v1.tsx","utf8"),/Tes derniers défis/);
console.log(`Daily Challenge V1: deterministic 3/2/2 on five dates, ${nodes.length} catalog nodes, Europe/Paris boundaries, score and migration contract checks passed.`);
