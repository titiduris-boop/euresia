// Each sql() uses its own docker exec/psql process and PostgreSQL connection. No remote DB.
import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { readdirSync } from 'node:fs';
import { validateAnswer } from '../lib/learning/answer-validation-v1.ts';
const exec=promisify(execFile),root=fileURLToPath(new URL('../',import.meta.url)),name=`cpg-duels-v1-${process.pid}`;
if(spawnSync('docker',['info','--format','{{.ServerVersion}}'],{encoding:'utf8'}).status!==0) throw new Error('Local Docker required');
async function sql(query){const {stdout}=await exec('docker',['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-Atq','-c',query],{maxBuffer:8*1024*1024});return stdout.trim();}
const u=n=>`test_uuid(${n})`,lit=value=>`convert_from(decode('${Buffer.from(value).toString('hex')}','hex'),'UTF8')`,json=value=>`${lit(JSON.stringify(value))}::jsonb`;
const rpc=(fn,args)=>sql(`set role service_role; select public.${fn}_v1(${args})`);
const create=async(a=1,b=2)=>JSON.parse(await rpc('create_duel',`${u(a)},'Player_${b}'`)).duelId;
const respond=(action,id,actor=action==='cancel'?1:2)=>rpc(`${action}_duel`,`${u(actor)},'${id}'`);
const play=async(actor,id)=>JSON.parse(await rpc('get_duel_play_state',`${u(actor)},'${id}'`));
const result=async(actor,id)=>JSON.parse(await rpc('get_duel_result',`${u(actor)},'${id}'`));
const context=async(actor,id,q)=>JSON.parse(await rpc('get_duel_answer_context',`${u(actor)},'${id}','${q}'`));
const submitRaw=(actor,id,q,answer,correct,time=100)=>rpc('submit_duel_answer',`${u(actor)},'${id}','${q}',${json(answer)},${time===null?'null':time},${correct}`);
async function submit(actor,id,q,answer,time=100){const c=await context(actor,id,q);return JSON.parse(await submitRaw(actor,id,q,answer,validateAnswer(c.interactionType,answer,c.solution),time));}
async function answerNext(actor,id,correct=true,time=100){const state=await play(actor,id);assert.ok(state.question);return submit(actor,id,state.question.questionId,{selected_option:correct?'a':'b'},time);}
async function fill(actor,id,score){for(let n=0;n<10;n++) await answerNext(actor,id,n<score,n<score?99999:0);}
async function refriend(){
 assert.equal(await rpc('send_friend_request',`${u(1)},'Player_2'`),'sent');
 const request=await sql(`select id from friend_requests where requester_id=${u(1)} and addressee_id=${u(2)} and status='pending'`);
 assert.equal(await rpc('accept_friend_request',`${u(2)},'${request}'`),'accepted');
}
async function observe(query,label){const deadline=Date.now()+10000;while(Date.now()<deadline){if(Number(await sql(query))>0)return;await new Promise(r=>setTimeout(r,25));}throw new Error(`Concurrent wait not observed: ${label}`);}
const neutralTables=['attempts','user_knowledge_states','xp_events','streak_events','user_streaks','league_point_events','league_memberships','league_groups','league_seasons','user_global_ratings','user_domain_ratings','user_rating_history'];
async function learningSnapshot(){const out={};for(const table of neutralTables)out[table]=await sql(`select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]') from public.${table} t`);return out;}
try {
 await exec('docker',['run','--detach','--rm','--name',name,'--network','none','-e','POSTGRES_HOST_AUTH_METHOD=trust','-v',`${root}:/workspace:ro`,'postgres:17']);
 for(let n=0;;n++){if(spawnSync('docker',['exec',name,'pg_isready','-h','127.0.0.1','-U','postgres']).status===0)break;if(n>100)throw new Error('Postgres not ready');await new Promise(r=>setTimeout(r,100));}
 // The complete migration chain is already exercised by release QA suite 2.
 // For fast suite-5 runs, skip this redundant replay but retain all real Duels
 // fixture, concurrency, ownership and 10s->20s upgrade assertions below.
 const skipRedundantReplay=process.argv.includes('--skip-replay-covered-by-suite2');
 if(!skipRedundantReplay){
 // Independent empty database: replay the real schema/prerequisite chain, no content fixture.
 // Editorial Bastille dedup is excluded: it requires imported content absent from a new DB,
 // and defines no schema prerequisite referenced by Friends or Duels.
 await sql('create database migration_replay');
 const replayArgs=['exec',name,'psql','-U','postgres','-d','migration_replay','-v','ON_ERROR_STOP=1','-c',
  // Mock the minimum real auth.users schema required by current analytics migrations.
  // The separate historical Duel fixture below retains its original legacy schema.
  'create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key, created_at timestamptz not null default now()); create function auth.uid() returns uuid language sql as \'select null::uuid\';'];
 for(const file of readdirSync(`${root}/supabase/migrations`).filter(f=>f.endsWith('.sql')&&!f.includes('deduplicate_bastille')).sort()) replayArgs.push('-f',`/workspace/supabase/migrations/${file}`);
 try { await exec('docker',replayArgs,{maxBuffer:16*1024*1024}); } catch(e) {console.error(e.stdout,e.stderr);throw e;}
 // Roles are cluster-wide; the fixture bootstrap below creates its own names.
 await sql('drop database migration_replay');
 await sql('drop role anon; drop role authenticated; drop role service_role;');
 console.log('Empty PostgreSQL database: necessary sorted migration chain replayed before any fixture (editorial Bastille dedup excluded)');
 } else {
  console.log('SKIP duplicate all-migration replay in duels suite: release suite 2 runs full ordered migrations. Duels gameplay / SQL upgrade assertions still run.');
 }
 try{await exec('docker',['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/scripts/test-duels-v1.sql'],{maxBuffer:8*1024*1024});}catch(e){console.error(e.stdout,e.stderr);throw e;}
 await exec('docker',['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/supabase/migrations/20261005190000_duel_question_timer_v1.sql']);
 const before=await learningSnapshot();
 await sql(`create table public.test_race_gate(label text primary key,released boolean not null default false);
 create function public.test_wait_gate(p_label text) returns void language plpgsql security definer set search_path='' as $$
 declare deadline timestamptz:=clock_timestamp()+interval '30 seconds';begin
 loop
  if exists(select 1 from public.test_race_gate where label=p_label and released) then return;end if;
  if clock_timestamp()>deadline then raise exception 'Test gate timed out';end if;
  perform pg_sleep(0.05);
 end loop;end $$;
 create table test_completion_events(duel_id uuid primary key,completed_at timestamptz);
 create function test_completion_event() returns trigger language plpgsql as $$ begin
 if new.status='completed' then insert into public.test_completion_events values(new.id,new.completed_at);end if;return new;end $$;
 create trigger test_completion after update on duels for each row execute function test_completion_event();`);
 await assert.rejects(sql(`insert into duels(challenger_id,opponent_id,status,responded_at,started_at,completed_at) values(${u(1)},${u(2)},'completed',now(),now(),now())`),/New duel must be pending/);
 await assert.rejects(create(1,1),/Self duel/);await assert.rejects(create(1,3),/Friendship required/);await assert.rejects(create(1,99),/Opponent not found/);await assert.rejects(create(99,2),/Identity required/);
 let id=await create();
 assert.equal(await sql(`select challenger_id=${u(1)} and opponent_id=${u(2)} and status='pending' from duels where id='${id}'`),'t');
 assert.equal(await sql(`select count(*)=10 and count(distinct knowledge_node_id)=10 and count(distinct interaction_id)=10 and min(position)=1 and max(position)=10 from duel_questions where duel_id='${id}'`),'t');
 assert.equal(await sql(`select count(*)=10 and bool_and(i.validation_status='validated') from duel_questions q join interactions i on i.id=q.interaction_id join duel_question_solutions s on s.duel_question_id=q.id where q.duel_id='${id}'`),'t');
 assert.equal(await sql(`select count(distinct t.domain_id) from duel_questions q join knowledge_nodes n on n.id=q.knowledge_node_id join chapters c on c.id=n.chapter_id join themes t on t.id=c.theme_id where q.duel_id='${id}'`),'7');
 assert.doesNotMatch(await sql(`select jsonb_agg(public_payload_snapshot) from duel_questions where duel_id='${id}'`),/PRIVATE|solution|explanation/);
 await assert.rejects(create(2,1),/Open duel exists/);
 for(const action of ['accept','decline','cancel'])await assert.rejects(respond(action,id,3),/Forbidden/);
 await assert.rejects(respond('accept',id,1),/Forbidden/);await assert.rejects(respond('cancel',id,2),/Forbidden/);await assert.rejects(respond('decline',id,1),/Forbidden/);
 for(const fn of [()=>play(3,id),()=>result(3,id),()=>context(3,id,'00000000-0000-0000-0000-000000000001')])await assert.rejects(fn(),/Forbidden/);
 await assert.rejects(result(1,id),/not completed/);
 // Unfriend and accept serialize on the same existing Friends pair lock.
 const unfriendHold=sql(`begin;set local application_name='duels-unfriend-holder';set role service_role;select remove_friend_v1(${u(1)},'Player_2');select pg_sleep(1.5);commit;`);
 await observe("select count(*) from pg_stat_activity where application_name='duels-unfriend-holder' and wait_event='PgSleep'",'unfriend holder');
 const acceptWait=sql(`set application_name='duels-accept-waiter';set role service_role;select accept_duel_v1(${u(2)},'${id}')`);
 const friendshipRejected=assert.rejects(acceptWait,/not pending/);
 await observe("select count(*) from pg_locks l join pg_stat_activity a on a.pid=l.pid where a.application_name='duels-accept-waiter' and l.locktype='advisory' and not l.granted",'accept after unfriend');
 await unfriendHold;await friendshipRejected;assert.equal((await play(1,id)).status,'cancelled');
 const historical=id;
 await assert.rejects(respond('accept',historical),/not pending/);
 await refriend();
 await assert.rejects(respond('accept',historical),/not pending/);
 id=await create();assert.notEqual(id,historical);assert.equal((await play(1,historical)).status,'cancelled');
 const accepted=await Promise.all(Array.from({length:8},()=>respond('accept',id)));assert.ok(accepted.every(v=>v==='active'));
 const started=await sql(`select started_at from duels where id='${id}'`);await respond('accept',id);assert.equal(await sql(`select started_at from duels where id='${id}'`),started);
 await rpc('remove_friend',`${u(2)},'Player_1'`);assert.equal((await play(1,id)).status,'active');
 const aq=(await play(1,id)).question;const bq=JSON.parse(await sql(`select jsonb_build_object('questionId',id,'position',position,'interactionType',interaction_type,'prompt',prompt_snapshot,'publicPayload',public_payload_snapshot) from duel_questions where duel_id='${id}' and position=1`));assert.deepEqual({...aq,expiresAt:null},{...bq,expiresAt:null});
 const qs=JSON.parse(await sql(`select jsonb_agg(jsonb_build_object('id',id,'position',position) order by position) from duel_questions where duel_id='${id}'`));
 for(const actor of [1,2])await assert.rejects(submit(actor,id,qs[1].id,{selected_option:'a'}),/Expected (presented )?next question/);
 await assert.rejects(submitRaw(3,id,qs[0].id,{},true),/Forbidden/);

 const other=await create(4,5);await respond('accept',other,5);const otherQ=(await play(4,other)).question.questionId;
 await assert.rejects(submitRaw(1,id,otherQ,{},true),/Expected (presented )?next question/);
 // First answer wins including retries with changed answer, time and verdict.
 await submit(1,id,qs[0].id,{selected_option:'b'},0);await submit(1,id,qs[0].id,{selected_option:'a'},9999);
 assert.equal(await sql(`select count(*)=1 and bool_and(not is_correct and response_time_ms between 0 and 10000 and answer_payload='{"selected_option":"b"}'::jsonb) from duel_answers where duel_question_id='${qs[0].id}' and user_id=${u(1)}`),'t');
 await play(1,id);
 await Promise.all(Array.from({length:8},()=>submit(1,id,qs[1].id,{selected_option:'a'})));
 assert.equal(await sql(`select count(*) from duel_answers where duel_question_id='${qs[1].id}' and user_id=${u(1)}`),'1');
 // Hold an uncommitted authoritative answer; prove a second tab blocks on a real DB lock.
 await play(1,id);
 const hold=sql(`begin;set local application_name='duels-answer-holder';set role service_role;select submit_duel_answer_v1(${u(1)},'${id}','${qs[2].id}','{"selected_option":"a"}',10,true);select pg_sleep(1.5);commit;`);
 await observe("select count(*) from pg_stat_activity where application_name='duels-answer-holder' and wait_event='PgSleep'",'answer holder');
 const waiting=sql(`set application_name='duels-answer-waiter';set role service_role;select submit_duel_answer_v1(${u(1)},'${id}','${qs[2].id}','{"selected_option":"b"}',0,false)`);
 await observe("select count(*) from pg_stat_activity where application_name='duels-answer-waiter' and wait_event_type='Lock'",'second tab');await hold;await waiting;
 assert.equal(await sql(`select count(*)=1 and bool_and(is_correct) from duel_answers where duel_question_id='${qs[2].id}' and user_id=${u(1)}`),'t');
 await answerNext(1,id);assert.equal((await play(1,id)).nextPosition,5);
 assert.equal((await play(2,id)).answeredCount,0,'A cannot answer for B');await answerNext(2,id);assert.equal((await play(1,id)).answeredCount,4,'B cannot answer for A');
 const active=JSON.stringify(await play(1,id));assert.doesNotMatch(active,/PRIVATE|solution|explanation|is_correct|answer_payload|challengerScore|opponentScore|00000000/);
 for(const query of [`update duel_answers set is_correct=true where duel_id='${id}'`,`delete from duel_answers where duel_id='${id}'`,`update duel_questions set prompt_snapshot='changed' where duel_id='${id}'`,`delete from duel_questions where duel_id='${id}'`,`update duel_question_solutions set explanation_snapshot='changed'`,`delete from duel_question_solutions`])await assert.rejects(sql(query),/Immutable duel fact/);
 await assert.rejects(sql(`update duels set status='completed',completed_at=now() where id='${id}'`),/Completion requires/);
 for(let n=4;n<10;n++)await answerNext(1,id,n<9);assert.equal((await play(1,id)).nextPosition,null);assert.equal((await play(1,id)).status,'active');
 await assert.rejects(result(1,id),/not completed/);
 await assert.rejects(submitRaw(1,id,otherQ,{},true),/Expected (presented )?next question/);
 for(let n=1;n<10;n++)await answerNext(2,id,n<6);
 assert.equal((await play(1,id)).status,'completed');const r=await result(1,id);assert.equal(r.challengerScore,8);assert.equal(r.opponentScore,6);assert.equal(r.winner,'challenger');assert.equal(r.questions.length,10);assert.ok(r.questions.every(q=>q.correctAnswer.correct_option_id==='a' && q.explanation));
 assert.doesNotMatch(JSON.stringify(r),/00000000|email/);await assert.rejects(result(3,id),/Forbidden/);
 const profileFactsA=JSON.parse(await sql(`set role service_role; select public.get_profile_achievement_facts_v1(${u(1)})`));
 const profileFactsB=JSON.parse(await sql(`set role service_role; select public.get_profile_achievement_facts_v1(${u(2)})`));
 assert.deepEqual(profileFactsA,{completed_express_sessions:1,best_global_rating:512,completed_duels:1,won_duels:1});
 assert.deepEqual(profileFactsB,{completed_express_sessions:0,best_global_rating:800,completed_duels:1,won_duels:0});
 await assert.rejects(sql(`set role authenticated; select public.get_profile_achievement_facts_v1(${u(2)})`),/permission denied/);
 await assert.rejects(sql(`set role anon; select public.get_profile_achievement_facts_v1(${u(2)})`),/permission denied/);
 console.log('Profile achievement RPC: per-player aggregate scoping, completed Express only, historical max rating, strict completed Duel win and service_role ACL passed');
 const completedAt=await sql(`select completed_at from duels where id='${id}'`);await submit(1,id,qs[9].id,{selected_option:'a'});assert.equal(await sql(`select completed_at from duels where id='${id}'`),completedAt);
 const stableResult=await result(1,id);
 await Promise.all([1,2].flatMap(actor=>Array.from({length:8},()=>submit(actor,id,qs[9].id,{selected_option:'b'}))));
 assert.deepEqual(await result(1,id),stableResult);
 assert.equal(await sql(`select count(*) from duel_answers where duel_id='${id}'`),'20');
 assert.equal(await sql(`select count(*) from test_completion_events where duel_id='${id}'`),'1');
 await assert.rejects(respond('cancel',id),/not pending/);await assert.rejects(sql(`update duels set status='active',completed_at=null where id='${id}'`),/Invalid duel transition/);
 await refriend();
 // B then A: 6-8, independent of duration and difficulty.
 const second=await create();await respond('accept',second);await fill(2,second,8);assert.equal((await play(2,second)).status,'active');await fill(1,second,6);assert.equal((await result(2,second)).winner,'opponent');
 // Simultaneous last answers: lock holder and waiter both observed, then one completion.
 const third=await create();await respond('accept',third);
 for(let n=0;n<9;n++){await answerNext(1,third,n<7);await answerNext(2,third,n<7);}
 const last=(await play(1,third)).question.questionId;await play(2,third);
 const finalHold=sql(`begin;set local application_name='duels-final-holder';set role service_role;select submit_duel_answer_v1(${u(1)},'${third}','${last}','{"selected_option":"b"}',10,false);select pg_sleep(1.5);commit;`);
 await observe("select count(*) from pg_stat_activity where application_name='duels-final-holder' and wait_event='PgSleep'",'final holder');
 const finalWait=sql(`set application_name='duels-final-waiter';set role service_role;select submit_duel_answer_v1(${u(2)},'${third}','${last}','{"selected_option":"b"}',0,false)`);
 await observe("select count(*) from pg_stat_activity where application_name='duels-final-waiter' and wait_event_type='Lock'",'final waiter');const retries=[1,2].flatMap(actor=>Array.from({length:8},()=>submit(actor,third,last,{selected_option:'b'})));
 await finalHold;await finalWait;await Promise.all(retries);
 const finalAt=await sql(`select completed_at from duels where id='${third}'`);
 await Promise.all([1,2].flatMap(actor=>Array.from({length:8},()=>submit(actor,third,last,{selected_option:'a'}))));
 assert.equal(await sql(`select completed_at from duels where id='${third}'`),finalAt);
 assert.equal(await sql(`select count(*) from test_completion_events where duel_id='${third}'`),'1');
 assert.equal((await result(1,third)).winner,'draw');assert.equal((await result(1,third)).challengerScore,7);
 assert.equal(await sql(`select count(*) from duel_answers where duel_id='${third}'`),'20');
 // Explicit 20th-answer matrix. Only selected Q10 presentations are test-expired;
 // no wall-clock sleeps or production timer changes are involved.
 await sql(`create table test_expire_final(duel_id uuid,user_id uuid,primary key(duel_id,user_id));
 create function test_expire_final_presentation() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if exists(select 1 from public.test_expire_final where duel_id=new.duel_id and user_id=new.user_id) then
 new.presented_at:=clock_timestamp()-interval '1 day';
 else new.presented_at:=clock_timestamp()+interval '1 hour';end if;
 new.expires_at:=new.presented_at+interval '10 seconds';
 return new;end $$;
 create trigger zz_test_expire_final before insert on duel_question_presentations for each row execute function test_expire_final_presentation();`);
 const finalCases=[
  ['answer/answer',[],false],['timeout/answer',[1],false],
  ['answer/timeout',[2],false],['timeout/timeout',[1,2],false],
  ['8+8 final retries',[],true],['final/old retry/timeout',[2],false],
  ['final/read race',[],false],
 ];
 for(const [label,expired,many] of finalCases){
  const duel=await create();await respond('accept',duel);
  for(let n=0;n<9;n++){await answerNext(1,duel);await answerNext(2,duel);}
  assert.equal(await sql(`select count(*) from duel_answers where duel_id='${duel}'`),'18');
  for(const actor of expired)await sql(`insert into test_expire_final values('${duel}',${u(actor)})`);
  const lastA=(await play(1,duel)).question.questionId;
  const lastB=(await play(2,duel)).question.questionId;
  const previousB=await sql(`select id from duel_questions where duel_id='${duel}' and position=9`);
  const finish=actor=>expired.includes(actor)?play(actor,duel):submit(actor,duel,actor===1?lastA:lastB,{selected_option:'a'});
  const calls=many?[...Array.from({length:8},()=>finish(1)),...Array.from({length:8},()=>finish(2))]:[finish(1),finish(2)];
  if(label==='final/old retry/timeout')calls.push(submit(2,duel,previousB,{selected_option:'b'}));
  if(label==='final/read race')calls.push(play(1,duel),result(1,duel).catch(error=>{assert.match(error.stderr,/not completed/);return null;}));
  await Promise.all(calls);
  const final=await result(1,duel);
  const expectedA=expired.includes(1)?9:10,expectedB=expired.includes(2)?9:10;
  assert.equal(final.challengerScore,expectedA,label);assert.equal(final.opponentScore,expectedB,label);
  assert.equal(final.winner,expectedA>expectedB?'challenger':expectedB>expectedA?'opponent':'draw',label);
  assert.equal(await sql(`select count(*) from duel_answers where duel_id='${duel}'`),'20',label);
  for(const actor of [1,2])assert.equal(await sql(`select count(*) from duel_answers where duel_id='${duel}' and user_id=${u(actor)}`),'10',label);
  assert.equal(await sql(`select count(*) from test_completion_events where duel_id='${duel}'`),'1',label);
  const stamp=await sql(`select completed_at from duels where id='${duel}'`);
  const facts=await sql(`select coalesce(jsonb_agg(to_jsonb(a) order by a.user_id,a.duel_question_id),'[]') from duel_answers a where duel_id='${duel}'`);
  await Promise.all([1,2].flatMap(actor=>Array.from({length:8},()=>submit(actor,duel,actor===1?lastA:lastB,{selected_option:'b'}))));
  assert.equal(await sql(`select completed_at from duels where id='${duel}'`),stamp,label);
  assert.equal(await sql(`select count(*) from test_completion_events where duel_id='${duel}'`),'1',label);
  assert.equal(await sql(`select coalesce(jsonb_agg(to_jsonb(a) order by a.user_id,a.duel_question_id),'[]') from duel_answers a where duel_id='${duel}'`),facts,label);
  assert.deepEqual(await result(1,duel),final,label);
  assert.deepEqual(await learningSnapshot(),before,label);
  console.log(`Final-answer matrix ${label}: 10+10, score ${expectedA}-${expectedB}, ${final.winner}, one completion and stable retries`);
 }
 await sql('drop trigger zz_test_expire_final on duel_question_presentations;drop function test_expire_final_presentation();drop table test_expire_final;');
 // Decline/cancel retries and strict terminal states, unlimited history.
 for(const action of ['decline','cancel']){const d=await create();assert.equal(await respond(action,d),action==='decline'?'declined':'cancelled');await respond(action,d);await assert.rejects(respond('accept',d),/not pending/);}
 // Many opposing create connections: exactly one wins.
 const races=await Promise.allSettled(Array.from({length:8},(_,n)=>create(n%2?1:2,n%2?2:1)));
 assert.equal(races.filter(r=>r.status==='fulfilled').length,1);assert.equal(await sql(`select count(*) from duels where status in ('pending','active') and least(challenger_id,opponent_id)=${u(1)} and greatest(challenger_id,opponent_id)=${u(2)}`),'1');
 const open=races.find(r=>r.status==='fulfilled').value;const challenger=Number(await sql(`select right(challenger_id::text,1) from duels where id='${open}'`));await respond('cancel',open,challenger);
 // Observe opposite create blocked across an uncommitted transaction.
 const createHold=sql(`begin;set local application_name='duels-create-holder';set role service_role;select create_duel_v1(${u(1)},'Player_2');select pg_sleep(1.5);commit;`);
 await observe("select count(*) from pg_stat_activity where application_name='duels-create-holder' and wait_event='PgSleep'",'create holder');
 const createWait=sql(`set application_name='duels-create-waiter';set role service_role;select create_duel_v1(${u(2)},'Player_1')`);const rejected=assert.rejects(createWait,/Open duel exists/);
 await observe("select count(*) from pg_locks l join pg_stat_activity a on a.pid=l.pid where a.application_name='duels-create-waiter' and l.locktype='advisory' and not l.granted",'opposite create');await createHold;await rejected;
 const pending=await sql(`select id from duels where status='pending'`);await respond('cancel',pending);
 // Timer: real wall-clock expiry, independent clocks, immutable refresh, and distinct connections.
 const timed=await create();await respond('accept',timed);
 assert.equal(await sql(`select count(*) from duel_question_presentations where duel_id='${timed}'`),'0');
 const first=await play(1,timed),expiry=first.question.expiresAt;
 assert.ok(Date.parse(expiry)-Date.parse(first.serverNow)>9000);
 const timerStart=await sql(`select presented_at from duel_question_presentations where duel_id='${timed}'`);
 await sql('select pg_sleep(4)');
 assert.equal((await play(1,timed)).question.expiresAt,expiry);
 assert.equal(await sql(`select presented_at from duel_question_presentations where duel_id='${timed}' and user_id=${u(1)}`),timerStart);
 const tabs=await Promise.all(Array.from({length:8},()=>play(1,timed)));assert.ok(tabs.every(s=>s.question.expiresAt===expiry));
 const independent=await play(2,timed);assert.ok(Date.parse(independent.question.expiresAt)>Date.parse(expiry)+3000);
 assert.equal(await sql(`select count(*) from duel_question_presentations where duel_id='${timed}' and user_id=${u(1)}`),'1');
 await assert.rejects(sql(`set role service_role;update duel_question_presentations set expires_at=now()+interval '1 hour'`),/permission denied/);
 await assert.rejects(sql(`update duel_question_presentations set presented_at=now()`),/Immutable duel fact/);
 await sql('select pg_sleep(6.1)');
 // No browser callback ran. Late answer and lazy read race for exactly one timeout.
 const timeoutRace=await Promise.all([submit(1,timed,first.question.questionId,{selected_option:'a'},0),...Array.from({length:8},()=>play(1,timed))]);
 assert.equal(await sql(`select count(*)=1 and bool_and(not is_correct and answer_payload='{"timeout":true}'::jsonb and response_time_ms=10000) from duel_answers where duel_question_id='${first.question.questionId}' and user_id=${u(1)}`),'t');
 const next=await play(1,timed);assert.equal(next.answeredCount,1);assert.equal(next.nextPosition,2);assert.notEqual(next.question.questionId,first.question.questionId);
 assert.doesNotMatch(JSON.stringify(timeoutRace),/solution|explanation|is_correct|Score/);
 // Hold duel lock past expiry: queued submits must use clock_timestamp AFTER lock.
 const edge=await play(2,timed);const edgeQ=edge.question.questionId;
 const delay=Math.max(0,(Date.parse(edge.question.expiresAt)-Date.now())/1000)+0.2;
 const timerHold=sql(`begin;set local application_name='timer-holder';select id from duels where id='${timed}' for update;select pg_sleep(${delay});commit;`);
 await observe("select count(*) from pg_stat_activity where application_name='timer-holder' and wait_event='PgSleep'",'timer holder');
 const late=Promise.all(Array.from({length:8},()=>submit(2,timed,edgeQ,{selected_option:'a'},1)));
 await timerHold;await late;
 assert.equal(await sql(`select count(*)=1 and bool_and(not is_correct and answer_payload='{"timeout":true}'::jsonb) from duel_answers where duel_question_id='${edgeQ}' and user_id=${u(2)}`),'t');
 // 8 lazy timeout readers; then consume questions 2..10 without client timers.
 await sql('select pg_sleep(10.1)');
 await Promise.all(Array.from({length:8},()=>play(1,timed)));
 assert.equal((await play(1,timed)).answeredCount,2);
 // Test-only trigger sets newly presented deadlines into the past, preserving the exact 10s interval.
 await sql(`create function test_expired_presentation() returns trigger language plpgsql as $$ begin new.presented_at:=clock_timestamp()-interval '20 years';new.expires_at:=new.presented_at+interval '10 seconds';return new;end $$;
 create trigger zz_test_expired before insert on duel_question_presentations for each row execute function test_expired_presentation();`);
 // Existing Q3 was already served: wait for its original authoritative deadline.
 await sql('select pg_sleep(10.1)');
 for(let n=0;n<9;n++)await play(1,timed);
 assert.equal((await play(1,timed)).answeredCount,10);assert.equal((await play(1,timed)).question,null);
 // B's current question had no callback; resume resolves it as well.
 const longAbsent=await play(2,timed);
 await submit(2,timed,longAbsent.question.questionId,{selected_option:'a'},2147483647);
 for(let n=0;n<11;n++)await play(2,timed);
 await sql('drop trigger zz_test_expired on duel_question_presentations;drop function test_expired_presentation();');
 const timedResult=await result(1,timed);assert.equal(timedResult.challengerScore,0);assert.equal(timedResult.opponentScore,0);assert.equal(timedResult.winner,'draw');
 assert.ok(timedResult.questions.every(q=>q.ownAnswer.timeout));
 assert.deepEqual(await learningSnapshot(),before);
 // Other authoritative order: an answer commits after expiry but was decided before it.
 const early=await create();await respond('accept',early);
 const earlyQ=(await play(1,early)).question.questionId;
 const earlyHolder=sql(`begin;set local application_name='timer-answer-first';set role service_role;select submit_duel_answer_v1(${u(1)},'${early}','${earlyQ}','{"selected_option":"a"}',2147483647,true);select pg_sleep(10.1);commit;`);
 await observe("select count(*) from pg_stat_activity where application_name='timer-answer-first' and wait_event='PgSleep'",'early answer holder');
 const lazyWaiter=sql(`set application_name='timer-timeout-waiter';set role service_role;select get_duel_play_state_v1(${u(1)},'${early}')`);
 await observe("select count(*) from pg_stat_activity where application_name='timer-timeout-waiter' and wait_event_type='Lock'",'timeout reader behind answer');
 await earlyHolder;const resumed=JSON.parse(await lazyWaiter);assert.equal(resumed.nextPosition,2);
 assert.equal(await sql(`select count(*)=1 and bool_and(is_correct and not (answer_payload ? 'timeout') and response_time_ms between 0 and 10000) from duel_answers where duel_question_id='${earlyQ}' and user_id=${u(1)}`),'t');
 for(let n=1;n<10;n++)await answerNext(1,early);await fill(2,early,10);
 assert.equal((await result(1,early)).winner,'draw');
 assert.deepEqual(await learningSnapshot(),before);
 console.log('Timer PASS: actual 4s refresh/second tab, individual 10s clocks, late answer vs 8 timeout reads, 8 blocked boundary submits, 8 lazy reads, Q10 completion, forged time ignored, no callback, immutable presentation, 0 learning changes');
 // Rollback if catalog cannot supply all 7 domains; no partial duel or solutions.
 const counts=await sql('select (select count(*) from duels)||\',\'||(select count(*) from duel_questions)||\',\'||(select count(*) from duel_question_solutions)');
 await sql(`update interactions set validation_status='draft' where knowledge_node_id in(select n.id from knowledge_nodes n join chapters c on c.id=n.chapter_id join themes t on t.id=c.theme_id join domains d on d.id=t.domain_id where d.sort_order=7)`);
 await assert.rejects(create(),/Ten valid nodes/);assert.equal(await sql('select (select count(*) from duels)||\',\'||(select count(*) from duel_questions)||\',\'||(select count(*) from duel_question_solutions)'),counts);
 await sql(`update interactions set validation_status='validated' where id::text like '00000000-%' and id not in(${u(601)})`);
 await assert.rejects(sql(`insert into duels(challenger_id,opponent_id,status) values(${u(1)},${u(2)},'pending')`),/exactly 10/);
 // Replay the additive repair against a legacy orphan, preserving its snapshots/history.
 const legacy=await create();
 await sql(`delete from friendships where user_a_id=${u(1)} and user_b_id=${u(2)}`);
 await exec('docker',['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/supabase/migrations/20261005180000_duels_unfriend_hardening_v1.sql']);
 assert.equal((await play(1,legacy)).status,'cancelled');
 assert.equal(await sql(`select count(*) from duel_questions where duel_id='${legacy}'`),'10');
 await refriend();await assert.rejects(respond('accept',legacy),/not pending/);
 // Both authoritative orders, holder and blocked waiter on distinct PostgreSQL connections.
 const removeSql=`select public.remove_friend_v1(${u(1)},'Player_2')`;
 for(const [label,left,right] of [
  ['create/unfriend','create','remove'],['accept/unfriend','accept','remove'],
  ['cancel/accept','cancel','accept'],['decline/accept','decline','accept'],
  ['cancel/decline','cancel','decline'],['unfriend/opposite-create','remove','opposite'],
 ]) for(const reverse of [false,true]) {
  let raceId=null;
  if(!['create','opposite'].includes(left)&&!['create','opposite'].includes(right))raceId=await create();
  const statement=action=> action==='remove'?removeSql:action==='create'?`select public.create_duel_v1(${u(1)},'Player_2')`:
   action==='opposite'?`select public.create_duel_v1(${u(2)},'Player_1')`:
   `select public.${action}_duel_v1(${u(action==='cancel'?1:2)},'${raceId}')`;
  const first=reverse?right:left,secondAction=reverse?left:right;
  const holderName=`race-holder-${label}-${reverse}`,waiterName=`race-waiter-${label}-${reverse}`;
  await sql(`insert into public.test_race_gate(label) values('${holderName}')`);
  const holder=sql(`begin;set local statement_timeout='30s';set local application_name='${holderName}';set role service_role;${statement(first)};select public.test_wait_gate('${holderName}');commit;`);
  await observe(`select count(*) from pg_stat_activity where application_name='${holderName}' and wait_event='PgSleep'`,label);
  const waiter=sql(`set statement_timeout='8s';set application_name='${waiterName}';set role service_role;${statement(secondAction)}`);
  // Attach rejection handler immediately; rejection is an expected competing outcome.
  const settled=Promise.allSettled([holder,waiter]);
  try { await observe(`select count(*) from pg_stat_activity where application_name='${waiterName}' and wait_event_type='Lock'`,label+' blocked'); }
  finally { await sql(`update public.test_race_gate set released=true where label='${holderName}'`); }
  const outcomes=await settled;assert.equal(outcomes[0].status,'fulfilled');
  if(outcomes[1].status==='rejected')assert.match(outcomes[1].reason.stderr,/Duel not pending|Friendship required/);
  assert.equal(await sql(`select count(*) from duels d where status='pending' and not exists(select 1 from friendships f where f.user_a_id=least(d.challenger_id,d.opponent_id) and f.user_b_id=greatest(d.challenger_id,d.opponent_id))`),'0');
  if(raceId){const st=(await play(1,raceId)).status;
   if(first==='accept')assert.equal(st,'active');
   else assert.equal(st,first==='decline'?'declined':'cancelled');
   if(st==='active') { // Complete the authoritative accepted duel, including after unfriend.
    await fill(1,raceId,10);await fill(2,raceId,10);
   }
  }
  if(left==='remove'||right==='remove')await refriend();
  const remaining=await sql(`select id from duels where status='pending' and least(challenger_id,opponent_id)=${u(1)} and greatest(challenger_id,opponent_id)=${u(2)}`);
  if(remaining){const a=Number(await sql(`select right(challenger_id::text,1) from duels where id='${remaining}'`));await respond('cancel',remaining,a);}
  console.log(`Distinct-connection race ${label}, authoritative ${first}: passed`);
 }
 // All three insufficient pools: the fixture transaction has exactly zero facts after failure.
 for(const mode of ['nodes','domains','private-solution']) {
  const change=mode==='nodes'?`update interactions set validation_status='draft' where knowledge_node_id not in(select id from knowledge_nodes order by id limit 9)`:
   mode==='domains'?`update interactions set validation_status='draft' where knowledge_node_id in(select n.id from knowledge_nodes n join chapters c on c.id=n.chapter_id join themes t on t.id=c.theme_id join domains d on d.id=t.domain_id where d.sort_order=7)`:
   'delete from interaction_solutions';
  const zero=await sql(`begin;delete from duels;${change};
   do $$ begin begin perform public.create_duel_v1(${u(1)},'Player_2');raise exception 'Expected pool failure';
    exception when others then if SQLERRM <> 'Ten valid nodes across seven domains required' then raise;end if;end;end $$;
   select jsonb_build_array((select count(*) from duels),(select count(*) from duel_questions),(select count(*) from duel_question_solutions),(select count(*) from duel_answers));rollback;`);
  assert.equal(zero,'[0, 0, 0, 0]');console.log(`Atomic creation rollback ${mode}: 0/0/0/0`);
 }
 // Position constraints reject 0 and 11; context rejects a real question of another duel.
 for(const position of [0,11])await assert.rejects(sql(`insert into duel_questions(duel_id,position,interaction_id,knowledge_node_id,interaction_type,prompt_snapshot,public_payload_snapshot,base_difficulty_snapshot) values('${id}',${position},gen_random_uuid(),gen_random_uuid(),'qcm','x','{}',3)`),/check constraint/);
 await assert.rejects(context(1,id,otherQ),/Question not found/);
 // Every UI-facing RPC is private before completion, and C remains forbidden afterward.
 const privateDuel=await create();const createdText=JSON.stringify({duelId:privateDuel,status:'pending'});
 const noSecrets=value=>assert.doesNotMatch(typeof value==='string'?value:JSON.stringify(value),/is_correct|solution|explanation|answer_payload|challengerScore|opponentScore|00000000/);
 noSecrets(createdText);noSecrets(await rpc('get_duels_overview',u(1)));noSecrets(await play(1,privateDuel));
 noSecrets(await respond('accept',privateDuel));noSecrets(await answerNext(1,privateDuel));
 await assert.rejects(result(1,privateDuel),/not completed/);
 await assert.rejects(context(3,privateDuel,(await play(1,privateDuel)).question.questionId),/Forbidden/);
 await rpc('remove_friend',`${u(1)},'Player_2'`);await fill(2,privateDuel,10);
 for(let n=1;n<10;n++)await answerNext(1,privateDuel);
 await assert.rejects(result(3,privateDuel),/Forbidden/);await refriend();
 for(const action of ['cancel','decline']){const p=await create();noSecrets(await respond(action,p));}
 // Compare ALL public and private snapshot columns byte-for-byte through source edits.
 const snapshots=await sql(`select jsonb_agg(to_jsonb(q)||to_jsonb(s) order by q.position) from duel_questions q join duel_question_solutions s on s.duel_question_id=q.id where q.duel_id='${id}'`);
 await sql(`update interactions set prompt='MODIFIED',public_payload='{"options":[{"id":"b","label":"Changed"}]}';update interaction_solutions set solution_payload='{"correct_option_id":"b"}',explanation='MODIFIED';`);
 assert.equal(await sql(`select jsonb_agg(to_jsonb(q)||to_jsonb(s) order by q.position) from duel_questions q join duel_question_solutions s on s.duel_question_id=q.id where q.duel_id='${id}'`),snapshots);
 // End-to-end true/false and normalized short answers use the same backend helper.
 await sql(`update interactions i set interaction_type=case when d.sort_order=1 then 'short_answer' else 'true_false' end,public_payload='{}',validation_status='validated' from knowledge_nodes n join chapters c on c.id=n.chapter_id join themes t on t.id=c.theme_id join domains d on d.id=t.domain_id where i.knowledge_node_id=n.id;
 update interaction_solutions s set solution_payload=case when i.interaction_type='short_answer' then '{"accepted_answers":["École de Paris"]}'::jsonb else '{"value":true}'::jsonb end from interactions i where i.id=s.interaction_id;`);
 const formats=await create();await respond('accept',formats);
 for(let n=0;n<10;n++)for(const actor of [1,2]){const q=(await play(actor,formats)).question;
  const answer=q.interactionType==='short_answer'?{value:'  ECOLE   de\tPARIS  '}:{value:true};
  await submit(actor,formats,q.questionId,answer);
 }
 const formatsResult=await result(1,formats);assert.equal(formatsResult.challengerScore,10);assert.equal(formatsResult.opponentScore,10);assert.equal(formatsResult.winner,'draw');
 assert.ok(formatsResult.questions.some(q=>q.interactionType==='short_answer'));assert.ok(formatsResult.questions.some(q=>q.interactionType==='true_false'));
 // Historic snapshots survive source edits; correction of earlier QCMs stays unchanged.
 assert.deepEqual(await result(1,id),r);
 // Browser permissions on populated tables and every trusted RPC.
 for(const role of ['anon','authenticated','service_role'])for(const table of ['duels','duel_questions','duel_question_solutions','duel_answers','duel_question_presentations'])await assert.rejects(sql(`set role ${role}; select * from ${table}`),/permission denied/);
 assert.equal(await sql(`select bool_and(relrowsecurity) from pg_class where relname in ('duels','duel_questions','duel_question_solutions','duel_answers','duel_question_presentations')`),'t');
 assert.equal(await sql(`select count(*) from pg_policies where tablename in ('duels','duel_questions','duel_question_solutions','duel_answers','duel_question_presentations')`),'0');
 assert.equal(await sql(`select count(*) from pg_proc p cross join lateral aclexplode(p.proacl) a where p.pronamespace='public'::regnamespace and p.proname like '%duel%v1' and a.privilege_type='EXECUTE' and a.grantee not in(p.proowner,'service_role'::regrole::oid)`),'0');
 for(const role of ['anon','authenticated'])await assert.rejects(sql(`set role ${role}; select get_duel_answer_context_v1(${u(1)},'${id}','${qs[0].id}')`),/permission denied/);
 // Catalog-driven overload audit: nine entrypoints, six helpers, exactly one signature each.
 const functions=JSON.parse(await sql(`select jsonb_agg(jsonb_build_object('name',p.proname,'signature',p.oid::regprocedure::text,'owner',pg_get_userbyid(p.proowner),'definer',p.prosecdef,'path',p.proconfig) order by p.proname) from pg_proc p where p.pronamespace='public'::regnamespace and p.proname like '%duel%v1'`));
 assert.equal(functions.length,17);assert.equal(new Set(functions.map(f=>f.name)).size,17);
 assert.ok(functions.every(f=>f.definer&&f.owner==='postgres'));
 const entrypoints=['create_duel','accept_duel','decline_duel','cancel_duel','submit_duel_answer','get_duels_overview','get_duel_play_state','get_duel_result','get_duel_answer_context'];
 for(const f of functions)for(const role of ['anon','authenticated','service_role']) {
  assert.equal(await sql(`select has_function_privilege('${role}',${lit(f.signature)},'EXECUTE')`),role==='service_role'&&entrypoints.includes(f.name.replace(/_v1$/,''))?'t':'f');
 }
 console.log('RPC catalog audit: '+JSON.stringify(functions));
 assert.equal(await sql(`select bool_and(proconfig @> array['search_path=""']) from pg_proc where pronamespace='public'::regnamespace and proname like '%duel%v1'`),'t');
 const overview=JSON.parse(await rpc('get_duels_overview',u(1)));assert.equal(overview.completed.length,Number(await sql(`select count(*) from duels where status='completed' and ${u(1)} in(challenger_id,opponent_id)`)));assert.doesNotMatch(JSON.stringify(overview),/00000000|PRIVATE|email/);
 assert.deepEqual(JSON.parse(await rpc('get_duels_overview',u(3))),{received:[],toPlay:[],waiting:[],completed:[]});
 // Delete either participant with active answers: all facts cascade, survivor reads remain safe.
 await answerNext(4,other);await sql(`delete from auth.users where id=${u(4)}`);
 for(const table of ['duels','duel_questions','duel_answers'])assert.equal(await sql(`select count(*) from ${table} where ${table==='duels'?'id':'duel_id'}='${other}'`),'0');
 assert.equal(await sql('select count(*) from duel_question_solutions s left join duel_questions q on q.id=s.duel_question_id where q.id is null'),'0');
 await sql(`insert into auth.users values(${u(4)});update profiles set username='Player_4' where id=${u(4)};insert into friendships(user_a_id,user_b_id) values(${u(4)},${u(5)})`);
 const deletedOpponent=await create(4,5);await respond('accept',deletedOpponent,5);await answerNext(5,deletedOpponent);await sql(`delete from auth.users where id=${u(5)}`);assert.equal(await sql(`select count(*) from duels where id='${deletedOpponent}'`),'0');
 // Test the actual 20s SQL migration against a live isolated PostgreSQL database,
 // including a question already presented at 10s before the migration.
 const answerServed = async(actor,duel,served)=>{
  const q=served.question;
  assert.ok(q);
  const payload=q.interactionType==='short_answer'?{value:'École de Paris'}:
   q.interactionType==='true_false'?{value:true}:{selected_option:'a'};
  return submit(actor,duel,q.questionId,payload);
 };
 const classic=await create();await respond('accept',classic);
 const classicFirst=await play(1,classic);
 const dur=async(qid,actor=1)=>Number(await sql(`select extract(epoch from(expires_at-presented_at))::int from public.duel_question_presentations where duel_question_id='${qid}' and user_id=${u(actor)}`));
 assert.equal(await dur(classicFirst.question.questionId),10);
 await exec('docker',['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/supabase/migrations/20261014110000_duels_20_second_questions_v1.sql']);
 assert.equal(await dur(classicFirst.question.questionId),10,'Existing 10-second deadline must never be extended');
 assert.equal(await sql(`select count(*) from pg_constraint where conrelid='public.duel_question_presentations'::regclass and conname='duel_question_presentations_check' and pg_get_constraintdef(oid) like '%00:00:20%'`),'1');
 await answerServed(1,classic,classicFirst);
 for(let n=1;n<10;n++)await answerServed(1,classic,await play(1,classic));
 for(let n=0;n<10;n++)await answerServed(2,classic,await play(2,classic));
 assert.equal((await play(1,classic)).status,'completed');

 const twenty=await create();await respond('accept',twenty);
 const first20=await play(1,twenty);
 assert.equal(await dur(first20.question.questionId),20);
 assert.ok(Date.parse(first20.question.expiresAt)-Date.parse(first20.serverNow)>17000);
 await answerServed(1,twenty,first20);
 // A test-only trigger time-travels the second presentation to 11 seconds ago.
 // A server still configured at 10 seconds would reject this otherwise valid answer.
 await sql(`create function public.test_duel_budget_11s() returns trigger language plpgsql as $duel11$ begin
 new.presented_at=clock_timestamp()-interval '11 seconds';
 new.expires_at=new.presented_at+interval '20 seconds';return new;end $duel11$;
 create trigger zz_test_duel_budget_11s before insert on public.duel_question_presentations
 for each row execute function public.test_duel_budget_11s();`);
 const atEleven=await play(1,twenty);
 assert.equal(atEleven.question.position,2);
 assert.equal(await dur(atEleven.question.questionId),20);
 await answerServed(1,twenty,atEleven);
 assert.equal(await sql(`select count(*) from public.duel_answers where duel_question_id='${atEleven.question.questionId}' and user_id=${u(1)} and is_correct and response_time_ms between 11000 and 19999 and not(answer_payload?'timeout')`),'1');
 await sql('drop trigger zz_test_duel_budget_11s on public.duel_question_presentations;drop function public.test_duel_budget_11s();');
 // Ensure lazy expiration records 20,000ms, not the historical 10,000ms.
 await sql(`create function public.test_duel_budget_expired() returns trigger language plpgsql as $duel21$ begin
 new.presented_at=clock_timestamp()-interval '21 seconds';
 new.expires_at=new.presented_at+interval '20 seconds';return new;end $duel21$;
 create trigger zz_test_duel_budget_expired before insert on public.duel_question_presentations
 for each row execute function public.test_duel_budget_expired();`);
 const expired20=await play(1,twenty);
 assert.equal(expired20.question.position,3);
 const resumed20=await play(1,twenty);
 assert.equal(resumed20.answeredCount,3);
 assert.equal(resumed20.question.position,4);
 assert.equal(await sql(`select count(*) from public.duel_answers where duel_question_id='${expired20.question.questionId}' and user_id=${u(1)} and answer_payload='{"timeout":true}'::jsonb and response_time_ms=20000 and not is_correct`),'1');
 await sql('drop trigger zz_test_duel_budget_expired on public.duel_question_presentations;drop function public.test_duel_budget_expired();');
 console.log('Duels 20s migration: historical 10s unchanged, new 20s, 11s answer accepted, 20,000ms timeout and first-answer integrity passed');
 assert.deepEqual(await learningSnapshot(),before);
 console.log('Duels PostgreSQL: all lifecycle, 10 snapshots/7 domains, order/resume, first-answer immutability, A/B/C isolation, scoring 8-6/6-8/7-7, public privacy, RLS/ACL, rollback and both user cascades passed');
 console.log('Real distinct connections: 8 opposite creates, 8 accept retries, 8 identical submissions; observed blocked unfriend/accept, create, second-tab answer and simultaneous final answer transactions passed');
 console.log('Learning neutrality: mutation tripwires + exact full-row before/after equality for '+neutralTables.join(', '));
}finally{await exec('docker',['stop',name]).catch(()=>{});}
