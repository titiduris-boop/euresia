import assert from 'node:assert/strict';
import { gradeLevels } from './test-daily-challenge-selection-v1-2.mjs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const exec=promisify(execFile), root=process.cwd(), name=`euresia-daily-pg-${process.pid}`;
const actor='70000000-0000-0000-0000-000000000001';
async function docker(args,options={}){return (await exec('docker',args,{maxBuffer:8*1024*1024,...options})).stdout.trim()}
async function sql(query){return docker(['exec',name,'psql','-U','postgres','-d','postgres','-X','-v','ON_ERROR_STOP=1','-Atq','-c',query])}
const roleCall=call=>`set role service_role; ${call}`;
const ensure=date=>sql(roleCall(`select public.ensure_daily_challenge_v1('${date}')`));
const start=date=>sql(roleCall(`select public.start_daily_challenge_v1('${actor}','${date}')`));
const state=date=>sql(roleCall(`select public.get_daily_challenge_state_v1('${actor}','${date}')`)).then(JSON.parse);
const getQuestions=challenge=>sql(`select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'position',q.position,'domain',q.domain,'node',q.knowledge_node_id,'interaction',q.interaction_id,'type',q.interaction_type,'prompt',q.prompt_snapshot,'public',q.public_payload_snapshot,'solution',s.solution_snapshot,'explanation',s.explanation_snapshot) order by q.position),'[]') from public.daily_challenge_questions_v1 q join public.daily_challenge_question_solutions_v1 s on s.question_id=q.id where q.challenge_id='${challenge}'`).then(JSON.parse);
const answer=(run,question,value,correct=true)=>{assert.notEqual(value,undefined,`answer value missing for run=${run} question=${question}`);return sql(roleCall(`select public.submit_daily_challenge_answer_v1('${actor}','${run}','${question}','${JSON.stringify(value)}'::jsonb,${correct})`))};
const result=(run,who=actor)=>sql(roleCall(`select public.get_daily_challenge_result_v1('${who}','${run}')`)).then(JSON.parse);
async function waitPostgres(){for(let i=0;i<100;i++){try{await docker(['exec',name,'pg_isready','-h','127.0.0.1','-U','postgres']);return}catch{await new Promise(r=>setTimeout(r,100))}}throw Error('PostgreSQL container did not become ready')}
let containerStarted=false;
try{
 await docker(['run','--detach','--rm','--name',name,'--network','none','-e','POSTGRES_HOST_AUTH_METHOD=trust','-v',`${root}:/workspace:ro`,'postgres:17']);containerStarted=true;
 await waitPostgres();await docker(['exec',name,'psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/scripts/test-daily-challenge-postgres-v1.sql']);
 // Generate legacy active and completed runs before applying the incremental migration.
 const legacyDate='2026-10-06',legacyChallenge=await ensure(legacyDate),legacyRun=JSON.parse(await start(legacyDate)).runId;
 const legacyQuestions=await getQuestions(legacyChallenge);
 assert.deepEqual(legacyQuestions.reduce((a,q)=>(a[q.type]++,a),{qcm:0,true_false:0,short_answer:0}),{qcm:3,true_false:2,short_answer:2});
 await answer(legacyRun,legacyQuestions[0].id,{value:true});
 const oldCompletedDate='2026-10-05',oldCompletedChallenge=await ensure(oldCompletedDate),oldCompletedRun=JSON.parse(await start(oldCompletedDate)).runId;
 for(const q of await getQuestions(oldCompletedChallenge))await answer(oldCompletedRun,q.id,{value:true});
 const historicalSnapshot=()=>sql(`select jsonb_build_object('challenges',(select jsonb_agg(c order by id) from daily_challenges_v1 c),'questions',(select jsonb_agg(q order by id) from daily_challenge_questions_v1 q),'solutions',(select jsonb_agg(s order by question_id) from daily_challenge_question_solutions_v1 s),'runs',(select jsonb_agg(r order by id) from daily_challenge_runs_v1 r),'answers',(select jsonb_agg(a order by id) from daily_challenge_answers_v1 a))`);
 const securitySnapshot=()=>sql(`select jsonb_build_object('functions',(select jsonb_agg(jsonb_build_object('oid',oid,'owner',proowner,'acl',proacl,'definer',prosecdef,'config',proconfig) order by oid) from pg_proc where pronamespace='public'::regnamespace and proname like '%daily_challenge%v1'),'tables',(select jsonb_agg(jsonb_build_object('oid',oid,'acl',relacl,'rls',relrowsecurity) order by oid) from pg_class where relnamespace='public'::regnamespace and relname like 'daily_challenge%v1'))`);
 const historicalBefore=await historicalSnapshot(),securityBefore=await securitySnapshot(),legacyState=await state(legacyDate),oldResult=await result(oldCompletedRun);
 await docker(['exec',name,'psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/supabase/migrations/20261009120000_daily_challenge_difficulty_v1_1.sql']);
 assert.equal(await historicalSnapshot(),historicalBefore,'migration preserves every legacy snapshot, run, answer and result');
 assert.equal(await securitySnapshot(),securityBefore,'V1 ownership, ACL, SECURITY DEFINER, search_path and RLS are unchanged');
 assert.equal(await ensure(legacyDate),legacyChallenge);
 assert.deepEqual(await getQuestions(legacyChallenge),legacyQuestions);
 assert.deepEqual(await state(legacyDate),legacyState);
 assert.deepEqual(await result(oldCompletedRun),oldResult);
 assert.equal(await historicalSnapshot(),historicalBefore,'ensure never regenerates a legacy challenge');
 // SQL-level selection determinism, accessibility before freshness, and all caps.
 const resolve=date=>sql(`select public.resolve_daily_challenge_selection_v1('${date}',(select array_agg(id order by md5('${date}'||id::text),id) from domains where is_active),1,0,0,0,array[]::uuid[],array[]::uuid[],'[]'::jsonb)`);
 assert.equal(await resolve('2040-04-01'),await resolve('2040-04-01'));
 const difficulties=challenge=>sql(`select jsonb_agg(i.base_difficulty order by q.position) from daily_challenge_questions_v1 q join interactions i on i.id=q.interaction_id where q.challenge_id='${challenge}'`).then(JSON.parse);
 const easyChallenge=await ensure('2040-04-01');
 assert.ok((await difficulties(easyChallenge)).every(d=>d===1));
 // The hardest fresh nodes must not displace repeated difficulty-1 questions.
 assert.ok((await difficulties(await ensure('2040-04-02'))).every(d=>d===1));
 // At equal difficulty, unused nodes beat nodes from the preceding seven days.
 await sql(`update interactions set base_difficulty=1`);
 const freshChallenge=await ensure('2040-04-03'),previousNodes=new Set((await getQuestions(easyChallenge)).map(q=>q.node));
 assert.ok((await getQuestions(freshChallenge)).every(q=>!previousNodes.has(q.node)));
 for(const level of [2,3,4,5]){
  await sql(`update interactions i set base_difficulty=case when d.sort_order=1 then ${level} else 1 end from knowledge_nodes n join chapters c on c.id=n.chapter_id join themes t on t.id=c.theme_id join domains d on d.id=t.domain_id where i.knowledge_node_id=n.id`);
  const challenge=await ensure(`2040-04-${10+level}`),values=await difficulties(challenge);
  assert.equal(Math.max(...values),level);assert.equal(values.filter(d=>d===level).length,1);
 }
 // Every domain has easy candidates, but only a difficulty-3 short answer can complete 4/2/1.
 await sql(`update interactions set base_difficulty=case when interaction_type='short_answer' then 3 else 1 end`);
 assert.equal((await difficulties(await ensure('2040-04-20'))).filter(d=>d===3).length,1);
 await sql(`update interactions i set base_difficulty=n.base_difficulty from knowledge_nodes n where n.id=i.knowledge_node_id`);
 // V1.2 must preserve all existing V1 and V1.1 challenge data and security.
 const v11Questions=await getQuestions(easyChallenge),beforeV12=await historicalSnapshot(),securityV12=await securitySnapshot();
 await docker(['exec',name,'psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/supabase/migrations/20261009130000_daily_challenge_balanced_levels_v1_2.sql']);
 assert.equal(await historicalSnapshot(),beforeV12);assert.equal(await securitySnapshot(),securityV12);
 assert.equal(await ensure('2040-04-01'),easyChallenge);assert.deepEqual(await getQuestions(easyChallenge),v11Questions);
 const balanced=async date=>{const id=await ensure(date);const qs=await getQuestions(id);assert.equal(qs.length,7);assert.equal(new Set(qs.map(q=>q.domain)).size,7);assert.equal(new Set(qs.map(q=>q.node)).size,7);assert.equal(new Set(qs.map(q=>q.interaction)).size,7);assert.deepEqual(qs.reduce((a,q)=>(a[q.type]++,a),{qcm:0,true_false:0,short_answer:0}),{qcm:4,true_false:2,short_answer:1});return {id,qs,levels:await difficulties(id)}};
 const assertExact=levels=>assert.deepEqual([...levels].sort((a,b)=>a-b),[1,1,1,2,2,4,5]);
 assertExact((await balanced('2040-04-21')).levels);
 assert.equal(await resolve('2040-04-22'),await resolve('2040-04-22'),'V1.2 is deterministic before persistence');
 // Only domain 1 can provide level 5; reserve it globally, regardless of domain order.
 await sql(`update interactions i set validation_status='draft' from knowledge_nodes n join chapters c on c.id=n.chapter_id join themes t on t.id=c.theme_id join domains d on d.id=t.domain_id where i.knowledge_node_id=n.id and i.base_difficulty=5 and d.sort_order<>1`);
 const scarce=await balanced('2040-04-22');assertExact(scarce.levels);
 const five=scarce.qs[scarce.levels.indexOf(5)];
 assert.equal(Number(await sql(`select d.sort_order from knowledge_nodes n join chapters c on c.id=n.chapter_id join themes t on t.id=c.theme_id join domains d on d.id=t.domain_id where n.id='${five.node}'`)),1);
 // Crossed quotas force level-5/free answer, level-4/true-false, level-2/true-false.
 await sql(`update interactions i set validation_status=case when (d.sort_order=1 and i.interaction_type='short_answer' and i.base_difficulty=5) or (d.sort_order=2 and i.interaction_type='true_false' and i.base_difficulty=4) or (d.sort_order=3 and i.interaction_type='true_false' and i.base_difficulty=2) or (d.sort_order>3 and i.interaction_type='qcm' and i.base_difficulty in (1,2)) then 'validated' else 'draft' end from knowledge_nodes n join chapters c on c.id=n.chapter_id join themes t on t.id=c.theme_id join domains d on d.id=t.domain_id where i.knowledge_node_id=n.id`);
 assertExact((await balanced('2040-04-23')).levels);
 await sql(`update interactions set validation_status='validated' where interaction_type in ('qcm','true_false','short_answer')`);
 await sql(`update interactions set validation_status='draft' where base_difficulty=5`);
 const fallback=await balanced('2040-04-24');assert.deepEqual(gradeLevels(fallback.levels),{missed:1,distance:1});
 assert.deepEqual(await balanced('2040-04-24'),fallback);
 assert.equal(await resolve('2040-04-25'),await resolve('2040-04-25'));
 // Exercise fractional values without changing the existing numeric schema.
 await sql(`update interactions set validation_status='validated',base_difficulty=case base_difficulty when 2 then 2.5 when 4 then 3.5 else base_difficulty end; update interactions set validation_status='draft' where base_difficulty=3`);
 const fractional=await balanced('2040-04-26');assert.deepEqual(gradeLevels(fractional.levels),{missed:3,distance:1.5});
 assert.ok(fractional.levels.some(d=>!Number.isInteger(d)));
 await sql(`update interactions i set base_difficulty=n.base_difficulty,validation_status='validated' from knowledge_nodes n where n.id=i.knowledge_node_id`);
 const previous=await balanced('2041-04-27'),previousNodeIds=new Set(previous.qs.map(q=>q.node));
 const fresh=await balanced('2041-04-28');assertExact(fresh.levels);
 assert.ok(fresh.qs.every(q=>!previousNodeIds.has(q.node)));
 // Benchmark inside PostgreSQL, excluding Docker and psql startup time.
 // Add 21,000 valid interactions to the disposable catalogue. Domain membership
 // is unchanged, keeping the representative and DP state bounds stable.
 await sql(`with copies as (insert into interactions(knowledge_node_id,interaction_type,prompt,public_payload,base_difficulty,validation_status) select i.knowledge_node_id,i.interaction_type,i.prompt,i.public_payload,i.base_difficulty,i.validation_status from interactions i cross join generate_series(1,100) copy where i.prompt like 'Question %' returning id,knowledge_node_id,interaction_type) insert into interaction_solutions(interaction_id,solution_payload,explanation) select copies.id,case copies.interaction_type when 'qcm' then '{"correct_option_id":"a"}'::jsonb when 'true_false' then '{"value":true}'::jsonb else '{"accepted_answers":["answer"]}'::jsonb end,'Stress fixture' from copies`);
 const measured=Number(await sql(`select extract(epoch from (clock_timestamp()-began))*1000 from (select clock_timestamp() began offset 0) timer cross join lateral (select public.ensure_daily_challenge_v1('2041-04-29') where timer.began is not null offset 0) generated`));
 assert.ok(measured<5000,'SQL generation must finish in under five seconds');
 console.log('V1.2 PostgreSQL generation: '+measured.toFixed(1)+'ms');
 const learningBefore=await sql(`select jsonb_build_object('attempts',(select count(*) from attempts),'xp',(select count(*) from xp_events),'streak',(select count(*) from user_streaks),'leaguePoints',(select count(*) from league_point_events),'globalRatings',(select count(*) from user_global_ratings),'domainRatings',(select count(*) from user_domain_ratings),'ratingHistory',(select count(*) from user_rating_history),'sessions',(select count(*) from learning_sessions),'runs',(select count(*) from mission_runs),'knowledge',(select count(*) from user_knowledge_states))`);
 const catalogDates=['2026-10-07','2026-10-08','2026-10-09','2026-11-01','2027-01-01'];
 for(const date of catalogDates){const id=await ensure(date);assert.equal(await ensure(date),id);const selected=await getQuestions(id);assert.equal(selected.length,7);assert.equal(new Set(selected.map(q=>q.domain)).size,7);assert.equal(new Set(selected.map(q=>q.node)).size,7);assert.deepEqual(selected.reduce((a,q)=>(a[q.type]++,a),{qcm:0,true_false:0,short_answer:0}),{qcm:4,true_false:2,short_answer:1});if(date===catalogDates[0]){const interaction=selected[0].interaction;await sql(`update interactions set prompt='Catalog changed later' where id='${interaction}'`);assert.deepEqual(await getQuestions(id),selected)}}
 // Force three domains to require three different types. The solver must find the viable permutation.
 await sql(`update interactions i set validation_status=case when (select d.sort_order from knowledge_nodes n join chapters c on c.id=n.chapter_id join themes t on t.id=c.theme_id join domains d on d.id=t.domain_id where n.id=i.knowledge_node_id)=1 and i.interaction_type<>'qcm' then 'draft' when (select d.sort_order from knowledge_nodes n join chapters c on c.id=n.chapter_id join themes t on t.id=c.theme_id join domains d on d.id=t.domain_id where n.id=i.knowledge_node_id)=2 and i.interaction_type<>'true_false' then 'draft' when (select d.sort_order from knowledge_nodes n join chapters c on c.id=n.chapter_id join themes t on t.id=c.theme_id join domains d on d.id=t.domain_id where n.id=i.knowledge_node_id)=3 and i.interaction_type<>'short_answer' then 'draft' else i.validation_status end`);
 const reassigned=await ensure('2040-05-31');const reQuestions=await getQuestions(reassigned);assert.equal(reQuestions.length,7);assert.deepEqual(reQuestions.reduce((a,q)=>(a[q.type]++,a),{qcm:0,true_false:0,short_answer:0}),{qcm:4,true_false:2,short_answer:1});
 // The forced short-answer domain loses its candidates, so failure is explicit and atomic.
 await sql(`update interactions i set validation_status='draft' from knowledge_nodes n join chapters c on c.id=n.chapter_id join themes t on t.id=c.theme_id join domains d on d.id=t.domain_id where i.knowledge_node_id=n.id and i.interaction_type='short_answer' and d.sort_order<>4`);
 await assert.rejects(ensure('2040-05-30'),/No valid 7-domain interaction assignment with 4 QCM, 2 TRUE_FALSE and 1 SHORT_ANSWER/);
 assert.equal(Number(await sql(`select count(*) from daily_challenges_v1 where challenge_date='2040-05-30'`)),0,'failed generation is atomic');
 // Restore the fixture for the independent concurrency cases.
 await sql(`update interactions set validation_status='validated' where interaction_type in ('qcm','true_false','short_answer')`);
 const concurrentDate='2040-06-01';const ids=await Promise.all(Array.from({length:16},()=>ensure(concurrentDate)));assert.equal(new Set(ids).size,1,'same-date ensure converges to one challenge id');
 const ch=ids[0],qs=await getQuestions(ch);assert.equal(qs.length,7);assert.deepEqual(qs.map(q=>q.position),[1,2,3,4,5,6,7]);assert.equal(new Set(qs.map(q=>q.domain)).size,7);assert.equal(new Set(qs.map(q=>q.node)).size,7);assert.equal(new Set(qs.map(q=>q.interaction)).size,7);assert.deepEqual(qs.reduce((a,q)=>(a[q.type]++,a),{qcm:0,true_false:0,short_answer:0}),{qcm:4,true_false:2,short_answer:1});
 const counts=JSON.parse(await sql(`select jsonb_build_object('challenges',(select count(*) from daily_challenges_v1 where challenge_date='${concurrentDate}'),'questions',(select count(*) from daily_challenge_questions_v1 where challenge_id='${ch}'),'solutions',(select count(*) from daily_challenge_question_solutions_v1 s join daily_challenge_questions_v1 q on q.id=s.question_id where q.challenge_id='${ch}'))`));assert.deepEqual(counts,{challenges:1,questions:7,solutions:7});
 const otherIds=await Promise.all([ensure('2040-06-02'),ensure('2040-06-03')]);assert.equal(new Set(otherIds).size,2);
 const runRows=await Promise.all(Array.from({length:16},()=>start(concurrentDate).then(JSON.parse)));assert.equal(new Set(runRows.map(x=>x.runId)).size,1,'concurrent starts converge');const run=runRows[0].runId;assert.ok(runRows.every(x=>x.status==='active'));
 const secondActor='70000000-0000-0000-0000-000000000002';
 await sql(`insert into auth.users(id) values('${secondActor}')`);
 const secondRun=JSON.parse(await sql(roleCall(`select public.start_daily_challenge_v1('${secondActor}','${concurrentDate}')`))).runId;
 assert.notEqual(secondRun,run);
 assert.equal(await sql(`select challenge_id from daily_challenge_runs_v1 where id='${secondRun}'`),ch,'all players share one daily challenge');
 assert.deepEqual(await getQuestions(ch),qs);
 const active=await state(concurrentDate);const privateNames=/solution|correct_answer|correctAnswer|is_correct|isCorrect|explanation|accepted_answers|expected_answer/i;assert.equal(privateNames.test(JSON.stringify(active)),false,'active state contains no solution fields');await assert.rejects(result(run),/Not completed/);
 // First-writer-wins under simultaneous distinct Q1 submissions. The request that lost delivery is retried.
 const q1=qs[0].id;const race=await Promise.allSettled(Array.from({length:12},(_,i)=>answer(run,q1,{selected_option:i%2?'a':'b'},i%2===0)));assert.ok(race.some(r=>r.status==='fulfilled'));assert.equal(Number(await sql(`select count(*) from daily_challenge_answers_v1 where run_id='${run}' and question_id='${q1}'`)),1);const first=JSON.parse(await sql(`select user_answer from daily_challenge_answers_v1 where run_id='${run}' and question_id='${q1}'`));await answer(run,q1,first,true);assert.equal(Number(await sql(`select count(*) from daily_challenge_answers_v1 where run_id='${run}' and question_id='${q1}'`)),1);
 // Q2 can never get ahead of Q1; retry it after Q1 is canonical, then Q3 is rejected until Q2.
 const seqDate='2040-06-04',seqRun=JSON.parse(await start(seqDate)).runId,seqQs=await getQuestions(await sql(`select id from daily_challenges_v1 where challenge_date='${seqDate}'`));
 const seqRace=await Promise.allSettled([answer(seqRun,seqQs[0].id,{value:true}),answer(seqRun,seqQs[1].id,{value:false})]);assert.equal(Number(await sql(`select count(*) from daily_challenge_answers_v1 where run_id='${seqRun}' and position=1`)),1);assert.ok(seqRace.some(r=>r.status==='fulfilled'));const q2Count=Number(await sql(`select count(*) from daily_challenge_answers_v1 where run_id='${seqRun}' and position=2`));if(!q2Count)await answer(seqRun,seqQs[1].id,{value:false});
 const gapDate='2040-06-06',gapRun=JSON.parse(await start(gapDate)).runId,gapQs=await getQuestions(await sql(`select id from daily_challenges_v1 where challenge_date='${gapDate}'`));await answer(gapRun,gapQs[0].id,{value:true});await assert.rejects(answer(gapRun,gapQs[2].id,{value:true}));await answer(gapRun,gapQs[1].id,{value:false});await answer(gapRun,gapQs[2].id,{value:true});
 // Six canonical answers then a concurrent final-answer/retry race.
 const finalDate='2040-06-05',finalRun=JSON.parse(await start(finalDate)).runId,finalQs=await getQuestions(await sql(`select id from daily_challenges_v1 where challenge_date='${finalDate}'`));for(let i=0;i<6;i++)await answer(finalRun,finalQs[i].id,{value:i%2===0},i%2===0);
 const finalRace=await Promise.allSettled(Array.from({length:16},(_,i)=>answer(finalRun,finalQs[6].id,{value:i%2===0},i%2===0)));assert.ok(finalRace.some(r=>r.status==='fulfilled'));assert.equal(Number(await sql(`select count(*) from daily_challenge_answers_v1 where run_id='${finalRun}'`)),7);const completed=JSON.parse(await sql(`select jsonb_build_object('status',status,'completedAt',completed_at) from daily_challenge_runs_v1 where id='${finalRun}'`));assert.equal(completed.status,'completed');
 const results=await Promise.all(Array.from({length:12},()=>result(finalRun)));assert.ok(results.every(x=>JSON.stringify(x)===JSON.stringify(results[0])));await assert.rejects(result(finalRun,'70000000-0000-0000-0000-000000000002'));const retry=await answer(finalRun,finalQs[6].id,{value:false},false);assert.deepEqual(JSON.parse(retry),{recorded:true});assert.equal(Number(await sql(`select count(*) from daily_challenge_answers_v1 where run_id='${finalRun}'`)),7);
 // Streak uses challenge_date across gaps/months/years. Complete fixture runs with seven facts per date.
 async function completeFixtureDay(date){const challenge=await ensure(date),runId=JSON.parse(await start(date)).runId;await sql(`insert into daily_challenge_answers_v1(run_id,challenge_id,question_id,position,user_answer,is_correct) select '${runId}',q.challenge_id,q.id,q.position,'{"value":true}'::jsonb,true from daily_challenge_questions_v1 q where q.challenge_id='${challenge}' order by q.position;update daily_challenge_runs_v1 set status='completed',completed_at=clock_timestamp() where id='${runId}'`)}
 for(const day of ['2050-10-01','2050-10-02','2050-10-03'])await completeFixtureDay(day);assert.equal((await state('2050-10-03')).streak,3);
 await completeFixtureDay('2050-10-05');assert.equal((await state('2050-10-05')).streak,1);
 for(const day of ['2050-10-29','2050-10-30','2050-10-31','2050-11-01'])await completeFixtureDay(day);assert.equal((await state('2050-11-01')).streak,4);
 for(const day of ['2050-12-30','2050-12-31','2051-01-01'])await completeFixtureDay(day);assert.equal((await state('2051-01-01')).streak,3);
 const history=JSON.parse(await sql(roleCall(`select public.get_daily_challenge_history_v1('${actor}','2051-01-02')`)));assert.equal(history.length,7);assert.ok(history.every((row,index)=>!index||history[index-1].challengeDate>=row.challengeDate));assert.deepEqual(Object.keys(history[0]).sort(),['answers','challengeDate']);
 // Check RPC ACL/security metadata and that no Learning/economy rows were written.
 const sec=await sql(`select jsonb_build_object('definer',p.prosecdef,'searchPath',p.proconfig,'serviceExecute',has_function_privilege('service_role',p.oid,'execute'),'anonExecute',has_function_privilege('anon',p.oid,'execute'),'authExecute',has_function_privilege('authenticated',p.oid,'execute')) from pg_proc p where p.oid='public.ensure_daily_challenge_v1(date)'::regprocedure`);const secObj=JSON.parse(sec);assert.equal(secObj.definer,true);assert.deepEqual(secObj.searchPath,['search_path=""']);assert.equal(secObj.serviceExecute,true);assert.equal(secObj.anonExecute,false);assert.equal(secObj.authExecute,false);
 const helperSecurity=JSON.parse(await sql(`select jsonb_build_object('definer',p.prosecdef,'config',p.proconfig,'anon',has_function_privilege('anon',p.oid,'execute'),'auth',has_function_privilege('authenticated',p.oid,'execute'),'service',has_function_privilege('service_role',p.oid,'execute')) from pg_proc p where p.oid='public.resolve_daily_challenge_selection_difficulty_v1_1(date,uuid[],integer,integer,integer,integer,uuid[],uuid[],jsonb,integer)'::regprocedure`));
 assert.deepEqual(helperSecurity,{definer:true,config:['search_path=""'],anon:false,auth:false,service:false});
 for(const role of ['anon','authenticated'])await assert.rejects(sql(`set role ${role}; select public.ensure_daily_challenge_v1('2040-07-01')`),/permission denied/);
 assert.equal(await ensure(legacyDate),legacyChallenge);
 assert.deepEqual(await getQuestions(legacyChallenge),legacyQuestions,'legacy snapshots survive later catalogue and selection changes');
 assert.deepEqual(await state(legacyDate),legacyState);
 assert.deepEqual(await result(oldCompletedRun),oldResult);
 await docker(['exec',name,'psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/supabase/migrations/20261009140000_daily_challenge_yesterday_leaderboard_v1_3.sql']);
 await docker(['exec',name,'psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/scripts/test-daily-challenge-leaderboard-v1-3.sql']);
 const leaderboardDataSnapshot = `select jsonb_build_object('challenges',(select jsonb_agg(c order by id) from daily_challenges_v1 c),'questions',(select jsonb_agg(q order by id) from daily_challenge_questions_v1 q),'runs',(select jsonb_agg(r order by id) from daily_challenge_runs_v1 r),'answers',(select jsonb_agg(a order by id) from daily_challenge_answers_v1 a),'preferences',(select jsonb_agg(p order by user_id) from daily_challenge_leaderboard_preferences_v1_3 p),'profiles',(select jsonb_agg(p order by id) from profiles p))`;
 const leaderboardDataBefore = await sql(leaderboardDataSnapshot);
 await docker(['exec',name,'psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/supabase/migrations/20261009150000_daily_challenge_public_leaderboard_v1_4.sql']);
 assert.equal(await sql(leaderboardDataSnapshot), leaderboardDataBefore, 'V1.4 migration preserves historical challenges, snapshots, runs, answers, preferences and profiles');
 await docker(['exec',name,'psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/scripts/test-daily-challenge-leaderboard-v1-4.sql']);
 assert.equal(await sql(leaderboardDataSnapshot), leaderboardDataBefore, 'V1.4 reader tests roll back all fixture changes');
 const learning=await sql(`select jsonb_build_object('attempts',(select count(*) from attempts),'xp',(select count(*) from xp_events),'streak',(select count(*) from user_streaks),'leaguePoints',(select count(*) from league_point_events),'globalRatings',(select count(*) from user_global_ratings),'domainRatings',(select count(*) from user_domain_ratings),'ratingHistory',(select count(*) from user_rating_history),'sessions',(select count(*) from learning_sessions),'runs',(select count(*) from mission_runs),'knowledge',(select count(*) from user_knowledge_states))`);assert.equal(learning,learningBefore,'all existing Learning/economy table snapshots remain identical');
 console.log('Daily Challenge PostgreSQL: V1/V1.1 preservation, V1.2 balance, V1.3 leaderboard/privacy/DST, concurrency, SECURITY DEFINER ACL and Learning neutrality passed.');
}finally{if(containerStarted){try{await docker(['stop',name])}catch{}}}
