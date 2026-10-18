// Isolated PostgreSQL 17 only. No Supabase credentials or remote database.
import assert from 'node:assert/strict';
import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {readdirSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {loadContentCatalog} from './content/catalog-v2.mjs';
import {assertIsolatedV3Environment,testV3Postgres} from './content/culture-g-v3-postgres-fixture.mts';
if(process.argv.includes('--v3-staging'))assertIsolatedV3Environment();
const exec=promisify(execFile),name=`euresia-versions-pg-${process.pid}`;
const migration='20261013080035_interaction_catalog_versions_v2.sql';
// The V2 harness validates a historical pre-V2 database and its upgrade,
// so newer V4 migrations must be replayed only AFTER the V2 upgrade.
// All phases use isolated PostgreSQL databases; no production connection.
const migrationFiles=readdirSync('supabase/migrations')
 .filter(f=>f.endsWith('.sql')&&!f.includes('deduplicate_bastille')).sort();
assert.equal(migrationFiles.filter(f=>f===migration).length,1,'V2 migration must exist exactly once');
const beforeVersioning=migrationFiles.filter(f=>f<migration);
const afterVersioning=migrationFiles.filter(f=>f>migration);
assert.ok(afterVersioning.includes('20261017201952_v411_atomic_presentation_shadow.sql'),
 'V4.11 must run after V2; never silently omit release migrations');
const native=process.argv.includes('--native');
const nativeBin=resolve('.editorial-backups/pg-portable/pgsql/bin');
const nativeData=resolve('.editorial-backups/pg-test-'+process.pid);
const nativePort='55464';
const run=async(command,args)=>(await exec(command,args,{maxBuffer:24*1024*1024,windowsHide:true})).stdout.trim();
// On Windows postgres can inherit pg_ctl's pipe handles; wait on the control
// process exit with no pipes, not on an inherited server stdout closing.
const control=args=>new Promise((resolve,reject)=>{
 const child=spawn(join(nativeBin,'pg_ctl.exe'),args,{stdio:'ignore',windowsHide:true});
 child.once('error',reject);child.once('exit',code=>code===0?resolve(''):reject(new Error('pg_ctl failed: '+code)));
});
const docker=async args=>{
 if(!native)return run('docker',args);
 if(args[0]==='info')return run(join(nativeBin,'postgres.exe'),['--version']);
 if(args[0]==='run'){
  mkdirSync(nativeData,{recursive:true});
  await run(join(nativeBin,'initdb.exe'),['-D',join(nativeData,'data'),'-U','postgres','-A','trust','--encoding=UTF8','--locale=C']);
  return control(['-D',join(nativeData,'data'),'-l',join(nativeData,'server.log'),'-o',`-h 127.0.0.1 -p ${nativePort}`,'-w','start']);
 }
 if(args[0]==='rm')return control(['-D',join(nativeData,'data'),'-m','fast','-w','stop']);
 assert.equal(args[0],'exec');
 const command=args[2];
 const mapped=args.slice(3).map(a=>a.startsWith('/workspace/')?resolve(a.slice(11)):a.startsWith('/tmp/')?join(nativeData,a.slice(5)):a);
 return run(join(nativeBin,command+'.exe'),['-h','127.0.0.1','-p',nativePort,...mapped]);
};
// TCP excludes the image's temporary Unix-only initialization server.
const sql=(q,db='postgres')=>docker(['exec',name,'psql','-h','127.0.0.1','-U','postgres','-d',db,'-X','-Atq','-v','ON_ERROR_STOP=1','-c',"set timezone='UTC'; "+q]);
const role=(q,db='postgres')=>sql('set role service_role; '+q,db);
try {await docker(['info']);}catch(error){
 if(process.env.CI)throw error;
 console.log('BLOCKED_DOCKER: no PostgreSQL versioning or restore test executed locally.');process.exit(2);
}
const actor=n=>`'81000000-0000-4000-8000-${String(n).padStart(12,'0')}'`;
let started=false;
try {
 await docker(['run','--detach','--name',name,'--network','none','-e','POSTGRES_HOST_AUTH_METHOD=trust','-v',`${process.cwd()}:/workspace:ro`,'postgres:17']);started=true;
 for(let n=0;;n++){
  try{assert.equal(await sql('select 1'),'1');break;}catch{if(n>100)throw new Error('PostgreSQL not ready');await new Promise(r=>setTimeout(r,100));}
 }
 await sql(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;
  create table auth.users(id uuid primary key,created_at timestamptz not null default now());create function auth.uid() returns uuid language sql as $$select null::uuid$$;
  grant usage on schema public,auth to service_role,authenticated;`);
 const args=['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1'];
 for(const file of beforeVersioning)args.push('-f','/workspace/supabase/migrations/'+file);
 await docker(args);
 await sql(`insert into auth.users(id) select ('81000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid from generate_series(1,22)n;
  insert into mission_runs(user_id,mission_id) select id,'77777777-7777-4777-8777-777777777777' from auth.users where id<=${actor(18)};
  insert into diagnostic_runs(user_id,target_question_count,engine_version) values(${actor(19)},7,'v0');
  insert into learning_sessions(user_id,engine_version) values(${actor(20)},'v1');
  insert into session_slots(learning_session_id,position,intention,mission_id,selection_reason)
   select id,1,'discovery','77777777-7777-4777-8777-777777777777','Test before activation' from learning_sessions where user_id=${actor(20)};
  insert into attempts(user_id,interaction_id,knowledge_node_id,interaction_type,interaction_difficulty,answer_payload,is_correct)
   select ${actor(1)},id,knowledge_node_id,interaction_type,base_difficulty,'{"selected_option":"a"}',true from interactions where id='44444444-4444-4444-8444-444444444444';
  update profiles set username='Version_'||right(id::text,2);
  insert into friendships(user_a_id,user_b_id) values(${actor(1)},${actor(2)}),(${actor(3)},${actor(4)});
  -- Explicit easy/hard fixtures in every domain, using real schema constraints.
  do $$declare d record;t uuid;c uuid;n uuid;i uuid;l int;k text;begin
   for d in select id from domains where is_active loop
    insert into themes(domain_id,slug,name) values(d.id,'version-tests','Version tests') returning id into t;
    insert into chapters(theme_id,slug,name) values(t,'version-tests','Version tests') returning id into c;
    for l in 1..5 loop
     insert into knowledge_nodes(chapter_id,slug,title,knowledge_type,base_difficulty,importance,validation_status)
      values(c,'version-test-'||d.id||'-'||l,'Version test','CONCEPT',l,3,'validated') returning id into n;
     foreach k in array array['qcm','true_false','short_answer'] loop
      insert into interactions(knowledge_node_id,interaction_type,prompt,public_payload,base_difficulty,validation_status)
       values(n,k,'V1 '||k,case when k='qcm' then '{"options":[{"id":"a","label":"V1"},{"id":"b","label":"V2"},{"id":"c","label":"C"},{"id":"d","label":"D"}]}'::jsonb else '{}'::jsonb end,l,'validated') returning id into i;
      insert into interaction_solutions values(i,case k when 'qcm' then '{"correct_option_id":"a"}'::jsonb when 'true_false' then '{"value":true}'::jsonb else '{"accepted_answers":["V1"]}'::jsonb end,'V1 correction',now(),now());
     end loop;
    end loop;
   end loop;
  end $$;`);
 const oldDuel=JSON.parse(await role(`select create_duel_v1(${actor(1)},'Version_02')`)).duelId;
 const duelSnapshot=await sql(`select jsonb_agg(jsonb_build_object('q',to_jsonb(q),'s',to_jsonb(s)) order by q.position) from duel_questions q join duel_question_solutions s on s.duel_question_id=q.id where q.duel_id='${oldDuel}'`);
 const historical=await sql(`select jsonb_build_object('missions',(select jsonb_agg(to_jsonb(r) order by id) from mission_runs r),'diagnostics',(select jsonb_agg(to_jsonb(r) order by id) from diagnostic_runs r),'attempts',(select coalesce(jsonb_agg(to_jsonb(r)),'[]') from attempts r))`);
 // Native coherent backup before migration; restore it into a different DB.
 await docker(['exec',name,'pg_dump','-U','postgres','-Fc','-f','/tmp/before.dump','postgres']);
 await docker(['exec',name,'createdb','-U','postgres','restored_before']);
 await docker(['exec',name,'pg_restore','-U','postgres','-d','restored_before','/tmp/before.dump']);
 assert.equal(await sql('select count(*) from interactions','restored_before'),await sql('select count(*) from interactions'));
 await docker(['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/supabase/migrations/'+migration]);
 assert.equal(await sql(`select manifest_sha256=encode(sha256(convert_to((select jsonb_agg(to_jsonb(v)-'release_id' order by interaction_id)::text from interaction_versions_v2 v where release_id='legacy-v1'),'UTF8')),'hex') from content_releases_v2 where id='legacy-v1'`),'t','Baseline manifest is the actual immutable catalogue digest');
 assert.equal(await sql(`select count(*) from mission_runs where content_release_id='legacy-v1'`),'18');
 assert.equal(await sql(`select count(*) from diagnostic_runs where content_release_id='legacy-v1'`),'1');
 assert.equal(await sql(`select jsonb_build_object('missions',(select jsonb_agg(to_jsonb(r)-'content_release_id'-'content_client_protocol' order by id) from mission_runs r),'diagnostics',(select jsonb_agg(to_jsonb(r)-'content_release_id' order by id) from diagnostic_runs r),'attempts',(select coalesce(jsonb_agg(to_jsonb(r)-'content_release_id'-'presentation_id'),'[]') from attempts r))`),historical);
 const q=await sql(`select id from interactions where prompt='V1 qcm' order by id limit 1`);
 const unversionedAttempt=`insert into attempts(user_id,interaction_id,knowledge_node_id,interaction_type,interaction_difficulty,answer_payload,is_correct)
  select ${actor(22)},interaction_id,knowledge_node_id,interaction_type,base_difficulty,'{"selected_option":"a"}',true from interaction_versions_v2
   where release_id='legacy-v1' and interaction_id='${q}'`;
 await role(unversionedAttempt);
 assert.equal(await sql(`select content_release_id from attempts where user_id=${actor(22)}`),'legacy-v1','Old backend remains compatible before first activation');
 const presentation=JSON.parse(await role(`select present_question_v2(${actor(1)},'${q}')`));
 assert.doesNotMatch(JSON.stringify(presentation),/solution|correct_option|explanation/);
 const dailyBefore=JSON.parse(await role(`select start_daily_challenge_v1(${actor(1)},'2040-01-01')`));
 const learningTables=['attempts','user_knowledge_states','xp_events','streak_events','user_streaks','league_point_events','league_memberships','user_global_ratings','user_domain_ratings','user_rating_history'];
 const learningSnapshot=async()=>{
  const result={};for(const table of learningTables)result[table]=await sql(`select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]') from public.${table} t`);return result;
 };
 const learningBefore=await learningSnapshot();
 await role(`select stage_content_release_v2('test-v2',repeat('a',64),(select jsonb_agg((to_jsonb(v)-'release_id')||jsonb_build_object('prompt','V2 '||v.prompt,'explanation','V2 correction',
  'solution_payload',case interaction_type when 'qcm' then jsonb_build_object('correct_option_id',case when solution_payload->>'correct_option_id'='a' then 'b' else 'a' end)
   when 'true_false' then jsonb_build_object('value',not (solution_payload->>'value')::boolean) else '{"accepted_answers":["V2"]}'::jsonb end)) from interaction_versions_v2 v where release_id='legacy-v1'))`);
 const idempotentStage=`select stage_content_release_v2('test-v2',repeat('a',64),(select jsonb_agg(to_jsonb(v)-'release_id') from interaction_versions_v2 v where release_id='test-v2'))`;
 assert.equal(await role(idempotentStage),'test-v2');
 await assert.rejects(role(idempotentStage.replace("repeat('a',64)","repeat('b',64)")),/manifest mismatch/);
 await role(`select activate_content_release_v2('legacy-v1','test-v2')`);
 assert.equal(await sql('select requires_versioned_writes from content_activation_v2'),'t');
 await assert.rejects(role(unversionedAttempt),/Reload version-aware attempt server/);
 await assert.rejects(role(`insert into attempts(user_id,interaction_id,knowledge_node_id,interaction_type,interaction_difficulty,answer_payload,is_correct,mission_run_id,mission_step_id)
  select r.user_id,i.id,i.knowledge_node_id,i.interaction_type,i.base_difficulty,'{"selected_option":"a"}',true,r.id,s.id
   from mission_runs r join mission_steps s on s.mission_id=r.mission_id join interactions i on i.id=s.interaction_id
   where r.user_id=${actor(1)}`),/Reload version-aware attempt server/,'Old deployment cannot grade an old mission using active V2 solutions');
 assert.equal(await role(`select activate_content_release_v2('legacy-v1','test-v2')`),'test-v2');
 assert.deepEqual(await learningSnapshot(),learningBefore,'Activation leaves every stored learning result unchanged');
 await role(`insert into attempts(user_id,interaction_id,knowledge_node_id,interaction_type,interaction_difficulty,answer_payload,is_correct,content_release_id)
  select ${actor(20)},interaction_id,knowledge_node_id,interaction_type,base_difficulty,'{"selected_option":"a"}',true,'legacy-v1'
   from interaction_versions_v2 where release_id='legacy-v1' and interaction_id='${q}'`);
 assert.equal(await sql(`select jsonb_agg(jsonb_build_object('q',to_jsonb(q),'s',to_jsonb(s)) order by q.position) from duel_questions q join duel_question_solutions s on s.duel_question_id=q.id where q.duel_id='${oldDuel}'`),duelSnapshot);
 await role(`select accept_duel_v1(${actor(2)},'${oldDuel}')`);
 assert.equal(await sql(`select content_release_id from duels where id='${oldDuel}'`),'legacy-v1');
 const newDuel=JSON.parse(await role(`select create_duel_v1(${actor(3)},'Version_04')`)).duelId;
 assert.equal(await sql(`select content_release_id from duels where id='${newDuel}'`),'test-v2');
 assert.equal(await sql(`select count(*) from mission_runs where content_release_id='legacy-v1'`),'18');
 await assert.rejects(role(`insert into mission_runs(user_id,mission_id) values(${actor(21)},'77777777-7777-4777-8777-777777777777')`),/Reload mission client/);
 await role(`insert into mission_runs(user_id,mission_id,content_client_protocol) values(${actor(21)},'77777777-7777-4777-8777-777777777777',2)`);
 assert.equal(await sql(`select content_release_id from mission_runs where user_id=${actor(21)}`),'test-v2');
 await role(`insert into mission_runs(user_id,mission_id,learning_session_id,session_slot_id)
  select ${actor(20)},s.mission_id,s.learning_session_id,s.id from session_slots s join learning_sessions l on l.id=s.learning_session_id where l.user_id=${actor(20)}`);
 assert.equal(await sql(`select content_release_id from mission_runs where user_id=${actor(20)}`),'legacy-v1');
 assert.equal(await sql(`select solution_payload->>'correct_option_id' from interaction_versions_v2 v join question_presentations_v2 p using(release_id,interaction_id) where p.id='${presentation.presentationId}'`),'a');
 const newPresentation=JSON.parse(await role(`select present_question_v2(${actor(1)},'${q}')`));
 assert.equal(await sql(`select solution_payload->>'correct_option_id' from interaction_versions_v2 v join question_presentations_v2 p using(release_id,interaction_id) where p.id='${newPresentation.presentationId}'`),'b');
 assert.equal(JSON.parse(await role(`select start_daily_challenge_v1(${actor(1)},'2040-01-01')`)).runId,dailyBefore.runId);
 const dailyAfter=JSON.parse(await role(`select start_daily_challenge_v1(${actor(2)},'2040-01-01')`));
 assert.notEqual(dailyAfter.runId,dailyBefore.runId);
 assert.equal(await sql(`select c.content_release_id from daily_challenges_v1 c join daily_challenge_runs_v1 r on r.challenge_id=c.id where r.id='${dailyAfter.runId}'`),'test-v2');
 assert.equal(JSON.parse(await role(`select get_daily_challenge_state_v1(${actor(1)},'2040-01-01')`)).runId,dailyBefore.runId);
 assert.equal(await sql('select count(*) from interactions'),await sql('select count(*) from interactions','restored_before'),'No deletion, including legacy');
 // Browser roles cannot select private versions or invoke publication RPCs.
 for(const browser of ['anon','authenticated']){
  await assert.rejects(sql(`set role ${browser};select * from interaction_versions_v2`),/permission denied/);
  await assert.rejects(sql(`set role ${browser};select activate_content_release_v2('test-v2','legacy-v1')`),/permission denied/);
 }
 await assert.rejects(sql(`update interaction_versions_v2 set prompt='mutated' where interaction_id='${q}'`),/Immutable/);
 await assert.rejects(sql(`delete from interaction_versions_v2 where interaction_id='${q}'`),/Immutable/);
 await assert.rejects(sql(`update mission_runs set content_release_id='test-v2' where user_id=${actor(1)}`),/immutable/);
 const attempt=await role(`insert into attempts(user_id,interaction_id,knowledge_node_id,interaction_type,interaction_difficulty,answer_payload,is_correct,content_release_id,presentation_id)
  select ${actor(1)},interaction_id,knowledge_node_id,interaction_type,base_difficulty,'{"selected_option":"b"}',true,release_id,'${newPresentation.presentationId}' from interaction_versions_v2
   where release_id='test-v2' and interaction_id='${q}' returning id`);
 const savedAttempt=await sql(`select to_jsonb(a) from attempts a where id='${attempt}'`);
 await assert.rejects(role(`insert into attempts(user_id,interaction_id,knowledge_node_id,interaction_type,interaction_difficulty,answer_payload,is_correct,content_release_id,presentation_id)
  select ${actor(2)},interaction_id,knowledge_node_id,interaction_type,base_difficulty,'{}',true,release_id,'${newPresentation.presentationId}' from interaction_versions_v2 where release_id='test-v2' and interaction_id='${q}'`),/no rows/);
 const learningAtRollback=await learningSnapshot();
 await role(`select activate_content_release_v2('test-v2','legacy-v1')`);
 assert.equal(await sql('select requires_versioned_writes from content_activation_v2'),'t','Rollback retains safe write protocol');
 await assert.rejects(role(unversionedAttempt),/Reload version-aware attempt server/);
 await assert.rejects(role('update content_activation_v2 set requires_versioned_writes=false'),/Cannot disable versioned attempt enforcement/);
 assert.deepEqual(await learningSnapshot(),learningAtRollback,'Rollback leaves scores, ratings and new activity unchanged');
 assert.equal(await sql(`select to_jsonb(a) from attempts a where id='${attempt}'`),savedAttempt,'Rollback cannot erase new activity');
 assert.equal(await sql(`select solution_payload->>'correct_option_id' from interaction_versions_v2 v join question_presentations_v2 p using(release_id,interaction_id) where p.id='${newPresentation.presentationId}'`),'b','V2 presentation survives rollback');
 // Observe a real publication wait behind a run-creation SHARE lock.
 const held=sql(`begin;set local application_name='version-run-holder';set role service_role;
  insert into mission_runs(user_id,mission_id) values(${actor(22)},'77777777-7777-4777-8777-777777777777');select pg_sleep(1.5);commit;`);
 for(let n=0;;n++){if(await sql(`select exists(select 1 from pg_stat_activity where application_name='version-run-holder' and wait_event='PgSleep')`)==='t')break;if(n>100)throw new Error('Run holder not observed');await new Promise(r=>setTimeout(r,20));}
 const activation=sql(`set application_name='version-activation-waiter';set role service_role;select activate_content_release_v2('legacy-v1','test-v2')`);
 for(let n=0;;n++){if(await sql(`select exists(select 1 from pg_stat_activity where application_name='version-activation-waiter' and wait_event_type='Lock')`)==='t')break;if(n>100)throw new Error('Activation lock not observed');await new Promise(r=>setTimeout(r,20));}
 await held;await activation;
 assert.equal(await sql(`select content_release_id from mission_runs where user_id=${actor(22)}`),'legacy-v1');
 // Restore the versioned database, including old/new runs and their private versions.
 await docker(['exec',name,'pg_dump','-U','postgres','-Fc','-f','/tmp/versioned.dump','postgres']);
 await docker(['exec',name,'createdb','-U','postgres','restored_versioned']);
 await docker(['exec',name,'pg_restore','-U','postgres','-d','restored_versioned','/tmp/versioned.dump']);
 for(const table of ['interactions','interaction_solutions','interaction_versions_v2','content_activation_v2','question_presentations_v2','attempts','mission_runs','diagnostic_runs','daily_challenges_v1','daily_challenge_questions_v1','daily_challenge_question_solutions_v1','daily_challenge_runs_v1']){
  const snapshot=`select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]') from public.${table} t`;
  assert.equal(await sql(snapshot,'restored_versioned'),await sql(snapshot),`Exact native restore: ${table}`);
 }
 // Replay every subsequent production migration on the independently
 // restored VERSIONED database, not the pre-V2 historical snapshot.
 // No migration is skipped:  pre-V2 -> V2 -> post-V2 chronological order.
 const releaseDb='restored_versioned';
 const postCounts=`select jsonb_build_object('attempts',(select count(*) from public.attempts),
  'mission_runs',(select count(*) from public.mission_runs),
  'interaction_versions',(select count(*) from public.interaction_versions_v2),
  'question_presentations',(select count(*) from public.question_presentations_v2),
  'daily_runs',(select count(*) from public.daily_challenge_runs_v1))`;
 const beforePost=await sql(postCounts,releaseDb);
 const postArgs=['exec',name,'psql','-U','postgres','-d',releaseDb,'-v','ON_ERROR_STOP=1'];
 for(const file of afterVersioning)postArgs.push('-f','/workspace/supabase/migrations/'+file);
 await docker(postArgs);
 assert.equal(await sql(postCounts,releaseDb),beforePost,
  'Post-V2 migrations must not erase or duplicate historical fixture rows');
 for(const rel of ['v411_mission_presentations','v411_shadow_attempt_events','v414_pilot_invites']){
  assert.equal(await sql(`select to_regclass('public.${rel}') is not null`,releaseDb),'t',
   'Expected real post-V2 migration object: '+rel);
 }
 for(const signature of [
  'public.v411_issue_presentations(uuid,uuid,jsonb)',
  'public.v414_cohort_report()',
  'public.ensure_deep_retake_v1_7(uuid,text)',
  'public.get_daily_challenge_yesterday_leaderboard_v1_5(uuid)',
  'public.get_profile_daily_badge_facts_v14(uuid)'
 ]){
  assert.equal(await sql(`select to_regprocedure('${signature}') is not null`,releaseDb),'t',
   'Missing post-V2 RPC: '+signature);
  assert.equal(await sql(`select has_function_privilege('anon',to_regprocedure('${signature}'),'EXECUTE')`,releaseDb),'f',
   'Privileged RPC callable by anonymous browser: '+signature);
  assert.equal(await sql(`select has_function_privilege('service_role',to_regprocedure('${signature}'),'EXECUTE')`,releaseDb),'t',
   'Privileged RPC inaccessible to server: '+signature);
 }
 console.log('PASS full ordered local migrations: '+beforeVersioning.length+' pre-V2, V2, '+afterVersioning.length+
  ' post-V2 including V4.11/V4.12/V4.14/V1.7/UX V1.4, verified private RPCs and stable row counts.');
 // V3 test databases are cloned from restored_versioned. Migrate the template
 // FIRST so V3 gameplay tests exercise the ACTUAL active 20-second duel trigger,
 // rather than stale 10-second logic from the pre-V2 schema snapshot.
 if(process.argv.includes('--v3-staging'))await testV3Postgres({sql,docker,name,native,nativeData});
 await sql(`update interactions set prompt='Unexpected edit' where id='${q}'`);
 await assert.rejects(role(`select activate_content_release_v2('test-v2','legacy-v1')`),/Unexpected concurrent editorial change/);
 // Optional real coherent editorial snapshot: never uploaded to CI or Git.
 // Reconstruct its actual 9-table data in an independent local schema, take
 // a native archive, restore again, then verify every row and stage the V2.
 const snapshotIndex=process.argv.indexOf('--snapshot');
 if(snapshotIndex>=0){
  assert.ok(native,'Actual snapshot restore is restricted to local portable PostgreSQL');
  const snapshotFile=process.argv[snapshotIndex+1],bytes=readFileSync(snapshotFile),snapshot=JSON.parse(bytes);
  assert.equal(snapshot.project,'ishxjyxupdjooiundlfq');
  assert.equal(snapshot.consistency,'SINGLE_STATEMENT_MVCC_SNAPSHOT');
  const db='actual_editorial_input',restored='actual_editorial_restored';
  await docker(['exec',name,'createdb','-U','postgres',db]);
  await sql('create schema auth;create table auth.users(id uuid primary key,created_at timestamptz not null default now());create function auth.uid() returns uuid language sql as $$select null::uuid$$;grant usage on schema public,auth to service_role,authenticated;',db);
  const restoreSchema=['exec',name,'psql','-U','postgres','-d',db,'-v','ON_ERROR_STOP=1'];
  for(const file of beforeVersioning)restoreSchema.push('-f','/workspace/supabase/migrations/'+file);
  await docker(restoreSchema);
  await sql('truncate public.domains cascade;',db); // Isolated empty schema only.
  const tables=['domains','themes','chapters','knowledge_nodes','knowledge_node_sources','interactions','interaction_solutions','missions','mission_steps'];
  for(const table of tables){
   const json=JSON.stringify(snapshot.tables[table]);assert.ok(!json.includes('$snapshot$'));
   const seedFile=join(nativeData,table+'.sql');
   writeFileSync(seedFile,`insert into public.${table} select * from jsonb_populate_recordset(null::public.${table},$snapshot$${json}$snapshot$::jsonb);\n`);
   await docker(['exec',name,'psql','-U','postgres','-d',db,'-v','ON_ERROR_STOP=1','-f',seedFile]);
  }
  const compare=async database=>{
   for(const table of tables){
    const data=JSON.parse(await sql(`select jsonb_agg(to_jsonb(t) order by ${table==='interaction_solutions'?'interaction_id':'id'}) from public.${table} t`,database));
    assert.deepEqual(data,snapshot.tables[table],`Exact coherent snapshot restore: ${table}`);
   }
  };
  await compare(db);
  await docker(['exec',name,'pg_dump','-U','postgres','-Fc','-f','/tmp/actual-editorial.dump',db]);
  await docker(['exec',name,'createdb','-U','postgres',restored]);
  await docker(['exec',name,'pg_restore','-U','postgres','-d',restored,'/tmp/actual-editorial.dump']);
  await compare(restored);
  await docker(['exec',name,'psql','-U','postgres','-d',restored,'-v','ON_ERROR_STOP=1','-f','/workspace/supabase/migrations/'+migration]);
  const catalog=loadContentCatalog().map(e=>e.content);
  const local=new Map(catalog.flatMap(n=>n.interactions.map(q=>[q.slug,q])));
  const solutionMap=new Map(snapshot.tables.interaction_solutions.map(s=>[s.interaction_id,s]));
  const versions=snapshot.tables.interactions.map(i=>{
   const s=solutionMap.get(i.id),q=local.get(i.slug);
   return {interaction_id:i.id,knowledge_node_id:i.knowledge_node_id,interaction_type:i.interaction_type,base_difficulty:Number(i.base_difficulty),
    prompt:q?.prompt??i.prompt,public_payload:q?(q.type==='QCM'?{options:q.options.map(o=>({id:o.id,label:o.text}))}:{}):i.public_payload,
    solution_payload:q?(q.type==='TRUE_FALSE'?{value:q.solution.correct}:q.solution):s.solution_payload,explanation:q?.correction??s.explanation};
  });
  const planFile=join(nativeData,'actual-stage.sql');
  const sourceAdds=catalog.flatMap(n=>{
   const node=snapshot.tables.knowledge_nodes.find(r=>r.slug===n.slug);assert.ok(node);
   return n.sources.filter(s=>!snapshot.tables.knowledge_node_sources.some(r=>r.knowledge_node_id===node.id&&r.url===s.url)).map(s=>({knowledge_node_id:node.id,...s}));
  });
  assert.equal(sourceAdds.length,59);
  writeFileSync(planFile,`set role service_role;select stage_content_release_v2('actual-v2',repeat('f',64),$snapshot$${JSON.stringify(versions)}$snapshot$::jsonb,$sources$${JSON.stringify(sourceAdds)}$sources$::jsonb);select activate_content_release_v2('legacy-v1','actual-v2');\n`);
  await docker(['exec',name,'psql','-U','postgres','-d',restored,'-v','ON_ERROR_STOP=1','-f',planFile]);
  assert.equal(await sql("select count(*) from interaction_versions_v2 where release_id='actual-v2'",restored),'923');
  assert.equal(await sql('select count(*) from knowledge_nodes',restored),'320');
  assert.equal(await sql('select count(*) from knowledge_node_sources',restored),'504');
  await docker(['exec',name,'psql','-U','postgres','-d',restored,'-v','ON_ERROR_STOP=1','-f',planFile]);
  assert.equal(await sql('select count(*) from knowledge_node_sources',restored),'504','Second full publication adds no duplicate source');
  await role("select activate_content_release_v2('actual-v2','legacy-v1')",restored);
  assert.equal(await sql('select count(*) from knowledge_node_sources',restored),'504','Rollback retains additive factual references');
  const proof={testedAt:new Date().toISOString(),mode:'LOCAL_ISOLATED_POSTGRES_ONLY',engine:await docker(['info']),snapshotFile,
   catalogSha256:createHash('sha256').update(JSON.stringify(catalog)).digest('hex'),
   migrationSha256:createHash('sha256').update(readFileSync('supabase/migrations/'+migration)).digest('hex'),
   snapshotSha256:createHash('sha256').update(bytes).digest('hex'),snapshotConsistency:snapshot.consistency,restoredTables:tables,
   counts:Object.fromEntries(tables.map(t=>[t,snapshot.tables[t].length])),nativeRestore:true,exactAllRows:true,actualV2StagedAndActivatedLocally:true,
   sourceAdds:59,idempotentActualPublication:true,localRollback:true,playerDataIncluded:false,remoteWrites:0,archive:join(nativeData,'actual-editorial.dump'),
   archiveSha256:createHash('sha256').update(readFileSync(join(nativeData,'actual-editorial.dump'))).digest('hex')};
  writeFileSync('docs/editorial/CULTURE_G_V2_RESTORE_PROOF.json',JSON.stringify(proof,null,2)+'\n');
  console.log('PASS actual coherent snapshot: exact 9-table reconstruction and native pg_restore, 320 nodes / 923 versions; actual V2 activated only in local isolated database');
 }
 console.log('PASS PostgreSQL V2: real migration chain; 18 old missions + diagnostic; sessions, standalone, daily snapshots; immutable versions; RLS/ACL; idempotence; concurrent activation; rollback preserving new attempts; two native isolated pg_dump/pg_restore restores');
}catch(error){console.error(error.stdout??'',error.stderr??'');throw error;}
finally{if(started)await docker(['rm','-f',name]);}
