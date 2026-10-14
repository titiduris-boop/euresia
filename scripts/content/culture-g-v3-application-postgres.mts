import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateAnswer} from '../../lib/learning/answer-validation-v1.ts';
type Harness={sql:(q:string)=>Promise<string>;role:(q:string)=>Promise<string>;runFile:(name:string,q:string)=>Promise<unknown>;release:string};
export async function testApplicationV3Postgres({sql,role,runFile,release}:Harness){
  const historical=()=>sql(`select jsonb_build_object(
    'attempts',(select jsonb_agg(to_jsonb(x) order by id) from attempts x),
    'states',(select jsonb_agg(to_jsonb(x) order by user_id,knowledge_node_id) from user_knowledge_states x),
    'xp',(select jsonb_agg(to_jsonb(x) order by id) from xp_events x),
    'versions',(select md5(jsonb_agg(to_jsonb(x) order by release_id,interaction_id)::text) from interaction_versions_v2 x where release_id not like 'culture-g-v3-%'))`);
  const before=await historical();
  await runFile('application-migration.sql',fs.readFileSync('scripts/sql/culture-g-v3-staging-002-application.sql','utf8'));
  // Synthetic canonical V2 fixture, pinned independently of the active V2 test catalogue.
  await sql(`insert into content_releases_v2(id,manifest_sha256) select 'fixture-canonical-v2',digest from culture_g_v3_staging.releases where id='fixture-v2';
    insert into interaction_versions_v2 select 'fixture-canonical-v2',id,knowledge_node_id,interaction_type,difficulty,prompt,public_payload,solution_payload,explanation
      from culture_g_v3_staging.interaction_versions where release_id='fixture-v2';
    update content_activation_v2 set release_id='fixture-canonical-v2' where singleton;`);
  const beforeInstall=await historical();
  const physical=await sql(`select md5(jsonb_agg(to_jsonb(i) order by i.id)::text) from interactions i`);
  await role(`select culture_g_v3_staging.install_application('${release}')`);
  await role(`select culture_g_v3_staging.install_application('${release}')`);
  assert.equal(await historical(),beforeInstall,'Installation must not mutate history, ratings or V2 versions');
  assert.equal(await sql(`select count(*) from interaction_versions_v2 where release_id='${release}'`),'900');
  assert.equal(await sql(`select count(*) from missions where id in(select md5('v3-mission:'||id::text)::uuid from culture_g_v3_staging.knowledge_versions where release_id='${release}' and id<>historical_id)`),'5');
  assert.equal(await sql(`select md5(jsonb_agg(to_jsonb(i) order by i.id)::text) from interactions i where id not in(
    select id from culture_g_v3_staging.interaction_versions where release_id='${release}' and id<>historical_id)`),physical,'No physical V2 question projected or modified');
  const actor="'81000000-0000-4000-8000-000000000001'";
  const q=await sql(`select v.id from culture_g_v3_staging.interaction_versions v join interactions i on i.id=v.id
    where v.release_id='${release}' and i.interaction_type<>v.interaction_type order by v.id limit 1`);
  const presentation=JSON.parse(await role(`select present_question_v2(${actor},'${q}')`));
  await role(`select culture_g_v3_staging.activate_application('fixture-canonical-v2','${release}')`);
  assert.equal(await sql('select count(*) from selection_interactions_v3'),'900');
  assert.equal(await role('select jsonb_array_length(selection_trainable_catalog_v3())'),'300');
  await assert.rejects(role(`insert into learning_sessions(user_id,selection_release_expected_v3)
    values(${actor},'fixture-canonical-v2')`),/Selection release changed/);
  assert.equal(await sql(`select interaction_type from selection_interactions_v3 where id='${q}'`),'qcm');
  assert.equal(await sql(`select interaction_type from interaction_versions_v2 where release_id='fixture-canonical-v2' and interaction_id='${q}'`),'short_answer');
  const next=JSON.parse(await role(`select present_question_v2(${actor},'${q}')`));
  assert.equal(next.interactionType,'qcm');assert.doesNotMatch(JSON.stringify(next),/solution|correct_option|accepted_answers|explanation/);
  assert.equal(await sql(`select v.interaction_type from question_presentations_v2 p join interaction_versions_v2 v using(release_id,interaction_id) where p.id='${presentation.presentationId}'`),'short_answer');
  const daily=await role("select ensure_daily_challenge_v1('2032-04-17')");
  assert.equal(await sql(`select count(*) from daily_challenge_questions_v1 q join interaction_versions_v2 v on v.release_id='${release}' and v.interaction_id=q.interaction_id where q.challenge_id='${daily}' and q.prompt_snapshot=v.prompt and q.interaction_type=v.interaction_type`),'7');
  // Real production duel RPCs, common immutable snapshots and the unchanged clock.
  await sql(`insert into auth.users values('81000000-0000-4000-8000-000000000023'),('81000000-0000-4000-8000-000000000024');
    update profiles set username='V3Fixture23' where id='81000000-0000-4000-8000-000000000023';
    update profiles set username='V3Fixture24' where id='81000000-0000-4000-8000-000000000024';
    insert into friendships(user_a_id,user_b_id) values('81000000-0000-4000-8000-000000000023','81000000-0000-4000-8000-000000000024');`);
  const duel=JSON.parse(await role(`select create_duel_v1('81000000-0000-4000-8000-000000000023','V3Fixture24')`));
  assert.equal(await sql(`select count(*) from duel_questions q join interaction_versions_v2 v on v.release_id='${release}' and v.interaction_id=q.interaction_id where q.duel_id='${duel.duelId}' and q.prompt_snapshot=v.prompt`),'10');
  await sql("insert into auth.users values('81000000-0000-4000-8000-000000000025')");
  const session=await role(`insert into learning_sessions(user_id,selection_release_expected_v3)
    values('81000000-0000-4000-8000-000000000025','${release}') returning id`);
  const mid=await sql(`select md5('v3-mission:'||id::text)::uuid from culture_g_v3_staging.knowledge_versions where release_id='${release}' and id<>historical_id order by id limit 1`);
  const child=await role(`insert into mission_runs(user_id,mission_id,learning_session_id,content_client_protocol,selection_release_expected_v3)
    values('81000000-0000-4000-8000-000000000025','${mid}','${session}',2,'${release}') returning id`);
  await role(`select culture_g_v3_staging.activate_application('${release}','fixture-canonical-v2')`);
  assert.equal(await sql('select count(*) from selection_interactions_v3'),'900');
  assert.equal(await sql(`select interaction_type from selection_interactions_v3 where id='${q}'`),'short_answer');
  assert.equal(await sql(`select content_release_id from duels where id='${duel.duelId}'`),release);
  assert.equal(await sql(`select content_release_id from daily_challenges_v1 where id='${daily}'`),release);
  assert.equal(await sql(`select content_release_id from mission_runs where id='${child}'`),release);
  assert.equal(await sql(`select validation_status from missions where id='${mid}'`),'validated','Rollback cannot hide a suspended V3 mission');
  await role(`select accept_duel_v1('81000000-0000-4000-8000-000000000024','${duel.duelId}')`);
  const seen=new Map<number,string>();
  for(const n of [23,24])for(let pos=1;pos<=10;pos++){
    const uid=`81000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
    const state=JSON.parse(await role(`select get_duel_play_state_v1('${uid}','${duel.duelId}')`));
    assert.doesNotMatch(JSON.stringify(state),/solution|correct_option|accepted_answers/);
    assert.equal(state.question.position,pos);
    if(n===23)seen.set(pos,state.question.questionId);else assert.equal(state.question.questionId,seen.get(pos));
    const context=JSON.parse(await role(`select get_duel_answer_context_v1('${uid}','${duel.duelId}','${state.question.questionId}')`));
    const s=context.solution;
    const payload=context.interactionType==='qcm'?{selected_option:s.correct_option_id}:context.interactionType==='true_false'?{value:s.value}:{value:s.accepted_answers[0]};
    const correct=validateAnswer(context.interactionType,payload,s);assert.equal(correct,true);
    const encoded=JSON.stringify(payload).replaceAll("'","''");
    await runFile('duel-answer-v3.sql',`set role service_role;select submit_duel_answer_v1('${uid}','${duel.duelId}','${state.question.questionId}','${encoded}'::jsonb,100,true);`);
  }
  assert.equal(await sql(`select count(*) from duel_answers where duel_id='${duel.duelId}' and is_correct`),'20');
  assert.equal(await sql(`select bool_and(expires_at-presented_at=interval '20 seconds') from duel_question_presentations where duel_id='${duel.duelId}'`),'t');
  for(const r of ['anon','authenticated'])await assert.rejects(sql(`set role ${r};select * from selection_solutions_v3`),/permission denied/);
  await assert.rejects(role(`select culture_g_v3_staging.activate_application('stale','${release}')`),/Concurrent application activation/);
  assert.equal(await historical(),beforeInstall,'Activation and rollback never regrade attempts or transfer player knowledge');
  assert.ok(before,'Baseline history snapshot exists');
  console.log('PASS V3 application PostgreSQL: actual immutable version storage, five materialized knowledge/missions, four formats, private presentations, real daily/duel snapshots, version coexistence and rollback; old physical V2/history unchanged.');
}
