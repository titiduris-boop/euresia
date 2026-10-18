import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { selectBalanced, gradeLevels } from "./test-daily-challenge-selection-v1-2.mjs";
import { performance } from "node:perf_hooks";
import { getEuresiaChallengeDateV1 } from "../lib/daily-challenge/daily-challenge-date-v1.ts";
import { calculateMissionGameplayV2, summarizeExpressGameplayV2 } from "../lib/gamification/mission-gameplay-v2.ts";

type Interaction = { slug:string; type:string; difficulty:number; prompt:string; options?:{id:string;text:string}[]; solution:Record<string,unknown>; correction?:string };
type Node = { slug:string; domain:string; interactions:Interaction[]; editorial_review?:{status:string} };
const migration=readFileSync("supabase/migrations/20261007120000_daily_challenge_v1.sql","utf8");
const difficultyMigration=readFileSync("supabase/migrations/20261009120000_daily_challenge_difficulty_v1_1.sql","utf8");
const balancedMigration=readFileSync("supabase/migrations/20261009130000_daily_challenge_balanced_levels_v1_2.sql","utf8");
const nodes:Node[]=[];
function scan(dir:string){for(const entry of readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())scan(file);else if(file.endsWith(".json")){const parsed=JSON.parse(readFileSync(file,"utf8")) as Node;if(Array.isArray(parsed.interactions))nodes.push(parsed)}}}
scan("content/nodes");
const domains=["Arts & Culture","Économie","Géographie","Histoire","Politique & Institutions","Sciences","Sport"];
const targets={QCM:4,TRUE_FALSE:2,SHORT_ANSWER:1} as const;
function candidates(domain:string,type:keyof typeof targets,pool:Node[]){return pool.filter(n=>n.domain===domain&&n.editorial_review?.status==="approved").flatMap(n=>n.interactions.filter(i=>i.type===type).map(i=>({node:n,interaction:i}))).filter(({interaction:i})=>type==="QCM"?Array.isArray(i.options)&&typeof i.solution.correct_option_id==="string"&&i.options.some(o=>o.id===i.solution.correct_option_id):type==="TRUE_FALSE"?typeof i.solution.correct==="boolean":Array.isArray(i.solution.accepted_answers)&&i.solution.accepted_answers.length>0)}
function generate(date:string,pool=nodes,recent=new Set<string>()){
 const rows=domains.flatMap(domain=>(Object.keys(targets) as (keyof typeof targets)[]).flatMap(type=>candidates(domain,type,pool).map(({node,interaction})=>({domain,nodeId:node.slug,id:interaction.slug,type:type.toLowerCase(),difficulty:interaction.difficulty,node,interaction}))));
 const selected=selectBalanced(date,domains,rows,recent);
 if(!selected)throw new Error('No valid 7-domain interaction assignment');
 return selected.picks.map(({domain,node,interaction})=>({domain,nodeId:node.slug,interactionId:interaction.slug,type:interaction.type,difficulty:interaction.difficulty,prompt:interaction.prompt,public:interaction.type==="QCM"?{options:interaction.options!.map(o=>({id:o.id,label:o.text}))}:{},private:{solution:interaction.solution,explanation:interaction.correction??null}}));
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
const exact=generate(date,synthetic);
assert.deepEqual(exact.map(q=>q.difficulty).sort((a,b)=>a-b),[1,1,1,2,2,4,5]);
assert.deepEqual(generate(date,[...synthetic].reverse()),exact);
const recentHighLevels=new Set(synthetic.filter(n=>n.interactions[0].difficulty>=4).map(n=>n.slug));
assert.deepEqual(generate(date,synthetic,recentHighLevels).map(q=>q.difficulty).sort((a,b)=>a-b),[1,1,1,2,2,4,5],'exact balance wins even when all high levels were used recently');
const limitedFive=synthetic.filter(n=>n.interactions[0].difficulty!==5||n.domain===domains[0]);
assert.deepEqual(generate(date,limitedFive).map(q=>q.difficulty).sort((a,b)=>a-b),[1,1,1,2,2,4,5]);
assert.equal(generate(date,limitedFive).find(q=>q.difficulty===5)!.domain,domains[0]);
// Crossed type/domain constraints force both scarce high levels into specific domains.
const crossed=synthetic.filter(n=>{
 const i=n.interactions[0],d=domains.indexOf(n.domain);
 return d===0?i.type==='SHORT_ANSWER'&&i.difficulty===5:d===1?i.type==='TRUE_FALSE'&&i.difficulty===4:
 d===2?i.type==='TRUE_FALSE'&&i.difficulty===2:i.type==='QCM'&&[1,2].includes(i.difficulty);
});
assert.deepEqual(generate(date,crossed).map(q=>q.difficulty).sort((a,b)=>a-b),[1,1,1,2,2,4,5]);
for(const missing of [5,4,2,1]){
 const pool=synthetic.filter(n=>n.interactions[0].difficulty!==missing);
 const fallback=generate(date,pool);
 assert.equal(fallback.length,7);assert.deepEqual(generate(date,pool),fallback);
 assert.ok(gradeLevels(fallback.map(q=>q.difficulty)).missed>0);
}
const fractional=synthetic.map(n=>({...n,interactions:n.interactions.map(i=>({...i,difficulty:i.difficulty===2?2.5:i.difficulty===4?3.5:i.difficulty}))}));
const fractionResult=generate(date,fractional);
assert.ok(fractionResult.some(q=>!Number.isInteger(q.difficulty)));
assert.equal(gradeLevels(fractionResult.map(q=>q.difficulty)).missed,3);
assert.equal(gradeLevels(fractionResult.map(q=>q.difficulty)).distance,1.5);
const alternatives=synthetic.flatMap(n=>[n,{...n,slug:n.slug+'-fresh',interactions:n.interactions.map(i=>({...i,slug:i.slug+'-fresh'}))}]);
const recent=new Set(synthetic.map(n=>n.slug));
assert.ok(generate(date,alternatives,recent).every(q=>q.nodeId.endsWith('-fresh')));
assert.deepEqual(generate(date,alternatives,recent).map(q=>q.difficulty).sort((a,b)=>a-b),[1,1,1,2,2,4,5]);
assert.equal(generate(date,alternatives,new Set(alternatives.map(n=>n.slug))).length,7);
assert.throws(()=>generate(date,synthetic.filter(n=>n.interactions[0].type!=='SHORT_ANSWER')),/No valid 7-domain/);
// Exhaustive independent oracle on small constrained catalogues proves the DP
// chooses the global optimum, including decimals and scarcity of level 5.
for(let seed=0;seed<12;seed++){
 const types=['qcm','qcm','qcm','qcm','true_false','true_false','short_answer'];
 const levels=[1,2,2.5,3,3.5,4,5];
 const rows=domains.flatMap((domain,i)=>[0,1].map(j=>({domain,type:j===0?types[i]:types[(i+seed+1)%7],id:seed+'-'+i+'-'+j,nodeId:seed+'-'+i+'-'+j,difficulty:levels[(seed+i*3+j*2)%levels.length]})));
 let oracle={missed:Infinity,distance:Infinity};
 for(let mask=0;mask<128;mask++){
  const picks=domains.map((_,i)=>rows[i*2+((mask>>i)&1)]);
  if(picks.filter(q=>q.type==='qcm').length!==4||picks.filter(q=>q.type==='true_false').length!==2||picks.filter(q=>q.type==='short_answer').length!==1)continue;
  const quality=gradeLevels(picks.map(q=>q.difficulty));
  if(quality.missed<oracle.missed||(quality.missed===oracle.missed&&quality.distance<oracle.distance))oracle=quality;
 }
 const result=selectBalanced(date,domains,rows)!;
 assert.deepEqual({missed:result.missed,distance:result.distance},oracle);
}
const large=domains.flatMap(domain=>['qcm','true_false','short_answer'].flatMap(type=>Array.from({length:1000},(_,i)=>({domain,type,id:domain+type+i,nodeId:domain+type+i,difficulty:1+(i%9)/2}))));
const began=performance.now(),largeResult=selectBalanced(date,domains,large)!;
assert.equal(largeResult.missed,0);assert.ok(largeResult.maxStates<=1440);assert.equal(largeResult.representatives,84);
const elapsed=performance.now()-began;
assert.ok(elapsed<10000,'21,000 candidates must finish in under 10 seconds');
assert.match(balancedMigration,/create or replace function public.resolve_daily_challenge_selection_v1/);
assert.match(balancedMigration,/security definer set search_path=''/);
assert.match(balancedMigration,/order by mask,qcm,tf,missed,distance,repeated,tie/);
assert.match(balancedMigration,/between p_date-7 and p_date-1/);
assert.match(balancedMigration,/difficulty=target.level/);
assert.doesNotMatch(balancedMigration,/round\(|floor\(|ceil\(|create table|alter table|grant |revoke |ensure_daily_challenge_v1\(|update public|delete from/i);
const workflow=readFileSync('.github/workflows/daily-challenge-postgres.yml','utf8');
assert.ok(workflow.includes('workflow_dispatch:'), 'Isolated PostgreSQL suite is manually runnable');
assert.ok(workflow.includes('node scripts/test-daily-challenge-postgres-v1.mjs'), 'Workflow must execute the PostgreSQL integration harness');
const postgresHarness = readFileSync('scripts/test-daily-challenge-postgres-v1.mjs','utf8');
assert.ok(postgresHarness.includes('20261009130000_daily_challenge_balanced_levels_v1_2.sql'), 'Harness must apply the V1.2 migration');
assert.ok(postgresHarness.includes('test-daily-challenge-postgres-v1.sql'), 'Harness must establish the isolated database fixture');
console.log('Daily Challenge V1.2 PASS: exact balance, crossed constraints, scarce level 5, decimal fallback, independent oracle, freshness, historical/security contracts and scoring. 21,000 candidates: '+Math.round(elapsed)+'ms; peak states: '+largeResult.maxStates);
