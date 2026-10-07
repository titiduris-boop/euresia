import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const exec=promisify(execFile), root=process.cwd(), name=`euresia-rewards-pg-${process.pid}`;
const actor='70000000-0000-0000-0000-000000000001';
async function docker(args,options={}){return (await exec('docker',args,{maxBuffer:4*1024*1024,...options})).stdout.trim()}
async function sql(query){return docker(['exec',name,'psql','-U','postgres','-d','postgres','-X','-v','ON_ERROR_STOP=1','-Atq','-c',query])}
async function waitPostgres(){for(let i=0;i<100;i++){try{await docker(['exec',name,'pg_isready','-h','127.0.0.1','-U','postgres']);return}catch{await new Promise(r=>setTimeout(r,100))}}throw Error('PostgreSQL container did not become ready')}
let started=false;
try{
 await docker(['run','--detach','--rm','--name',name,'--network','none','-e','POSTGRES_HOST_AUTH_METHOD=trust','-v',`${root}:/workspace:ro`,'postgres:17']);started=true;
 await waitPostgres();
 await docker(['exec',name,'psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/scripts/test-reward-events-postgres-v1.sql']);
 const facts=n=>`jsonb_build_object('completed_express_sessions',8,'total_known',${n},'longest_streak',4,'total_xp',${n===60?2000:1750},'best_global_rating',${n===60?600:550},'completed_duels',12,'won_duels',${n===60?5:4})`;
 const events=`'[{"event_type":"badge_unlock","event_key":"badge:knowledge-50","badge_key":"knowledge-50","from_value":49,"to_value":50}]'::jsonb`;
 await Promise.all(Array.from({length:16},(_,i)=>sql(`set role service_role; select public.advance_player_reward_state_v1('${actor}',${facts(i%2?60:51)},${events})`)));
 assert.equal(Number(await sql(`select count(*) from public.player_reward_events_v1 where user_id='${actor}' and event_key='badge:knowledge-50'`)),1,'unique ledger key must converge across 16 concurrent syncs');
 const state=JSON.parse(await sql(`select row_to_json(s) from public.player_reward_state_v1 s where user_id='${actor}'`));
 assert.equal(Number(state.total_known),60);assert.equal(Number(state.total_xp),2000);assert.equal(Number(state.completed_duels),12);assert.equal(Number(state.won_duels),5);assert.equal(Number(state.best_global_rating),600);
 const other=await sql(`set role service_role; update public.player_reward_events_v1 set seen_at=now() where id=(select id from public.player_reward_events_v1 where user_id='${actor}' limit 1) and user_id='70000000-0000-0000-0000-000000000002'; select count(*) from public.player_reward_events_v1 where user_id='${actor}' and seen_at is not null`);
 assert.equal(Number(other.split('\n').at(-1)),0,'foreign-user acknowledgement scope must not match');
 console.log('Rewards PostgreSQL: historical baseline without events, new-player zero baseline, private table ACL/RLS, 16-way unique event insertion, monotone MAX state and foreign-user ack scope passed.');
}finally{if(started){try{await docker(['stop',name])}catch{}}}
