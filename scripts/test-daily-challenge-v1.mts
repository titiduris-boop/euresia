import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { getEuresiaChallengeDateV1 } from "../lib/daily-challenge/daily-challenge-date-v1.ts";
import { calculateMissionGameplayV2, summarizeExpressGameplayV2 } from "../lib/gamification/mission-gameplay-v2.ts";

type Interaction = { slug:string; type:string; difficulty:number; prompt:string; options?:{id:string;text:string}[]; solution:Record<string,unknown>; correction?:string };
type Node = { slug:string; domain:string; interactions:Interaction[]; editorial_review?:{status:string} };
const migration=readFileSync("supabase/migrations/20261007120000_daily_challenge_v1.sql","utf8");
const difficultyMigration=readFileSync("supabase/migrations/20261009120000_daily_challenge_difficulty_v1_1.sql","utf8");
const hash=(value:string)=>createHash("md5").update(value).digest("hex");
const nodes:Node[]=[];
function scan(dir:string){for(const entry of readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())scan(file);else if(file.endsWith(".json")){const parsed=JSON.parse(readFileSync(file,"utf8")) as Node;if(Array.isArray(parsed.interactions))nodes.push(parsed)}}}
scan("content/nodes");
const domains=["Arts & Culture","Économie","Géographie","Histoire","Politique & Institutions","Sciences","Sport"];
const targets={QCM:4,TRUE_FALSE:2,SHORT_ANSWER:1} as const;
function candidates(domain:string,type:keyof typeof targets,pool:Node[]){return pool.filter(n=>n.domain===domain&&n.editorial_review?.status==="approved").flatMap(n=>n.interactions.filter(i=>i.type===type).map(i=>({node:n,interaction:i}))).filter(({interaction:i})=>type==="QCM"?Array.isArray(i.options)&&typeof i.solution.correct_option_id==="string"&&i.options.some(o=>o.id===i.solution.correct_option_id):type==="TRUE_FALSE"?typeof i.solution.correct==="boolean":Array.isArray(i.solution.accepted_answers)&&i.solution.accepted_answers.length>0)}
function generate(date:string,pool=nodes,recent=new Set<string>()){
 const orderedDomains=[...domains].sort((a,b)=>hash(`${date}:${a}`).localeCompare(hash(`${date}:${b}`)));
 const picks:{domain:string;node:Node;interaction:Interaction}[]=[];
 function search(index:number,counts:Record<keyof typeof targets,number>,used:Set<string>,maxDifficulty:number):boolean{
  if(index===orderedDomains.length)return counts.QCM===4&&counts.TRUE_FALSE===2&&counts.SHORT_ANSWER===1;
  const domain=orderedDomains[index];
  const types=(Object.keys(targets) as (keyof typeof targets)[]).sort((a,b)=>hash(`${date}:${domain}:${a}`).localeCompare(hash(`${date}:${domain}:${b}`)));
  for(const type of types){if(counts[type]>=targets[type])continue;
   const rows=candidates(domain,type,pool).filter(row=>row.interaction.difficulty<=maxDifficulty&&!used.has(row.node.slug)).sort((a,b)=>a.interaction.difficulty-b.interaction.difficulty||Number(recent.has(a.node.slug))-Number(recent.has(b.node.slug))||hash(`${date}:${a.interaction.slug}:${a.node.slug}`).localeCompare(hash(`${date}:${b.interaction.slug}:${b.node.slug}`))||a.interaction.slug.localeCompare(b.interaction.slug));
   for(const row of rows.slice(0,1)){used.add(row.node.slug);counts[type]++;picks.push({domain,node:row.node,interaction:row.interaction});if(search(index+1,counts,used,maxDifficulty))return true;picks.pop();counts[type]--;used.delete(row.node.slug)}
  }return false;
 }
 let found=false;
 for(let maxDifficulty=2;maxDifficulty<=5;maxDifficulty++){if(search(0,{QCM:0,TRUE_FALSE:0,SHORT_ANSWER:0},new Set(),maxDifficulty)){found=true;break}}
 if(!found)throw new Error(`No valid 7-domain interaction assignment with 4 QCM, 2 TRUE_FALSE and 1 SHORT_ANSWER exists for challenge date ${date}`);
 return picks.map(({domain,node,interaction})=>({domain,nodeId:node.slug,interactionId:interaction.slug,type:interaction.type,difficulty:interaction.difficulty,prompt:interaction.prompt,public:interaction.type==="QCM"?{options:interaction.options!.map(o=>({id:o.id,label:o.text}))}:{},private:{solution:interaction.solution,explanation:interaction.correction??null}}));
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
assert.match(difficultyMigration,/p_qcm=4 and p_true_false=2 and p_short_answer=1/);
assert.match(difficultyMigration,/for v_max_difficulty in 2\.\.5 loop/);
assert.match(difficultyMigration,/and i\.base_difficulty<=p_max_difficulty/);
assert.match(difficultyMigration,/order by i\.base_difficulty,exists\(/);
assert.match(difficultyMigration,/between p_date-7 and p_date-1/);
assert.match(difficultyMigration,/security definer set search_path=''/);
assert.match(difficultyMigration,/revoke all on function public\.resolve_daily_challenge_selection_difficulty_v1_1.*from public,anon,authenticated,service_role/);
assert.doesNotMatch(difficultyMigration,/create table|alter table|drop |grant |p_actor_id|update public\.|delete from/i);
// The generation RPC is byte-for-byte unchanged except CREATE OR REPLACE and
// its diagnostic. In particular, locks, early historical return and snapshots survive.
const originalEnsure=migration.slice(migration.indexOf('create function public.ensure_daily'),migration.indexOf('create function public.start_daily')).replaceAll('\r\n','\n');
const newEnsure=difficultyMigration.slice(difficultyMigration.indexOf('create or replace function public.ensure_daily'),difficultyMigration.indexOf('-- CREATE OR REPLACE retains')).replaceAll('\r\n','\n');
assert.equal(newEnsure,originalEnsure.replace('create function','create or replace function').replace('3 QCM, 2 TRUE_FALSE and 2 SHORT_ANSWER','4 QCM, 2 TRUE_FALSE and 1 SHORT_ANSWER'));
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
// Synthetic pools exercise accessibility independently of current catalogue mix.
const synthetic:Node[]=domains.flatMap(domain=>(Object.keys(targets) as (keyof typeof targets)[]).flatMap(type=>[1,2,3,4,5].map(difficulty=>({
 slug:`${domain}-${type}-${difficulty}`,domain,editorial_review:{status:'approved'},interactions:[{
  slug:`${domain}-${type}-${difficulty}-question`,type,difficulty,prompt:'Question',options:[{id:'a',text:'A'},{id:'b',text:'B'}],
  solution:type==='QCM'?{correct_option_id:'a'}:type==='TRUE_FALSE'?{correct:true}:{accepted_answers:['answer']}
 }]
}))));
const date='2040-06-01';
const easy=generate(date,synthetic);
assert.ok(easy.every(q=>q.difficulty===1));
assert.deepEqual(generate(date,[...synthetic].reverse()),easy,'input order cannot affect determinism');
const recent=new Set(easy.map(q=>q.nodeId));
assert.deepEqual(generate(date,synthetic,recent),easy,'easy recent nodes beat harder fresh nodes');
const alternatives=synthetic.filter(n=>n.interactions[0].difficulty===1).flatMap(n=>[n,{...n,slug:`${n.slug}-fresh`,interactions:n.interactions.map(i=>({...i,slug:`${i.slug}-fresh`}))}]);
assert.ok(generate(date,alternatives,new Set(synthetic.map(n=>n.slug))).every(q=>q.nodeId.endsWith('-fresh')),'fresh candidates win at equal difficulty');
assert.equal(generate(date,alternatives,new Set(alternatives.map(n=>n.slug))).length,7,'recent repeats never prevent a valid challenge');
for(const level of [2,3,4,5]){
 const restricted=synthetic.filter(n=>n.domain!==domains[0]||n.interactions[0].difficulty===level);
 const result=generate(date,restricted);
 assert.equal(result.find(q=>q.domain===domains[0])!.difficulty,level);
 assert.ok(result.filter(q=>q.domain!==domains[0]).every(q=>q.difficulty===1));
}
// Easy questions exist in every domain, but not in the required type combination.
const missingType=synthetic.filter(n=>n.interactions[0].type!=='SHORT_ANSWER'||(n.domain===domains[0]&&n.interactions[0].difficulty===3));
assert.equal(generate(date,missingType).find(q=>q.type==='SHORT_ANSWER')!.difficulty,3);
assert.throws(()=>generate(date,synthetic.filter(n=>n.interactions[0].type!=='SHORT_ANSWER')),/No valid 7-domain/);
console.log(`Daily Challenge V1.1: deterministic 4/2/1 on five dates, ${nodes.length} nodes, easy priority, recent-repeat fallback, caps 2/3/4/5, historical snapshot guard, Europe/Paris, unchanged scoring and security contracts passed.`);
