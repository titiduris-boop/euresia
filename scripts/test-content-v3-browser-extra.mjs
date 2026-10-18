import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
export async function extraV3Recipe({page,admin,origin,release,userId,missionId,expressRunId,check}){
  assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname,'127.0.0.1');
  assert.match(release,/^culture-g-v3-browser-[a-f0-9]+$/);
  const checked=r=>{if(r.error)throw r.error;return r.data;};
  const post=async(url,data)=>{const r=await page.request.post(origin+url,{data});assert.ok(r.ok(),`${url}: ${r.status()} ${await r.text()}`);return r.json();};
  const solution=async(id,releaseId=release)=>checked(await admin.from('interaction_versions_v2').select('*').eq('release_id',releaseId).eq('interaction_id',id).single());
  const answer=v=>v.interaction_type==='qcm'?{selected_option:v.solution_payload.correct_option_id}:
    v.interaction_type==='true_false'?{value:v.solution_payload.value}:{value:v.solution_payload.accepted_answers[0]};
  for(let i=0;i<30;i++){
    const d=await post('/api/diagnostic/start',{kind:'deep'});assert.ok(d.item&&d.targetQuestionCount===30);
    assert.doesNotMatch(JSON.stringify(d),/solution_payload|accepted_answers|correct_option_id/);
    const v=await solution(d.item.interaction.id);assert.equal(d.item.interaction.prompt,v.prompt);
    const result=await post('/api/attempts',{interactionId:v.interaction_id,diagnosticRunId:d.diagnosticRunId,
      diagnosticItemId:d.item.id,answerPayload:answer(v)});assert.equal(result.isCorrect,true);
  }
  assert.equal((await post('/api/diagnostic/start',{kind:'deep'})).completed,true);
  const ratings=checked(await admin.from('user_domain_ratings').select('domain_id,rating').eq('user_id',userId));
  assert.equal(new Set(ratings.map(r=>r.domain_id)).size,7);
  check('V3 authenticated HTTP on browser session: deep diagnostic 30, immutable corrections, seven domain ratings');
  // Arrange a due state only for this newly created fictitious player's learned subject.
  const step=checked(await admin.from('mission_steps').select('interaction_id').eq('mission_id',missionId).not('interaction_id','is',null).limit(1))[0];
  const node=(await solution(step.interaction_id)).knowledge_node_id;
  checked(await admin.from('user_knowledge_states').update({current_state:'fragile',next_review_at:'2000-01-01T00:00:00Z'}).eq('user_id',userId).eq('knowledge_node_id',node));
  const review=await post('/api/sessions/review-v1');assert.ok(review.sessionId);
  const redirect=await page.request.post(origin+'/api/sessions/review-v1/next',{form:{sessionId:review.sessionId},maxRedirects:0});
  assert.equal(redirect.status(),307);
  const destination=new URL(redirect.headers().location,origin);assert.match(destination.pathname,/^\/missions\//);
  const next=await post('/api/mission-runs/start',{missionId:destination.pathname.split('/').at(-1),sessionId:review.sessionId,contentProtocolVersion:2});
  assert.ok(next.missionRunId);
  const questions=await post('/api/mission-runs/questions',{missionRunId:next.missionRunId});
  assert.doesNotMatch(JSON.stringify(questions),/solution_payload|accepted_answers|correct_option_id/);
  for(const q of questions.questions){
    const v=await solution(q.interaction.id);
    const result=await post('/api/attempts',{interactionId:v.interaction_id,missionRunId:next.missionRunId,
      missionStepId:q.stepId,answerPayload:answer(v)});assert.equal(result.isCorrect,true);
  }
  check('V3 reactivation: due knowledge, real review/next HTTP, three versioned answers while Express remains resumable');
  function activate(expected,target){
    for(const r of [expected,target])assert.ok(r==='e2e-v2'||r===release);
    const run=spawnSync('docker',['exec','supabase_db_culture-g-v2-e2e','psql','-U','postgres','-d','postgres','-Atq','-v','ON_ERROR_STOP=1',
      '-c',`set role service_role;select culture_g_v3_staging.activate_application('${expected}','${target}')`],{encoding:'utf8'});
    assert.equal(run.status,0,run.stderr);
  }
  const before=await post('/api/mission-runs/questions',{missionRunId:expressRunId});
  activate(release,'e2e-v2');
  assert.deepEqual(await post('/api/mission-runs/questions',{missionRunId:expressRunId}),before,'V3 plan survives rollback');
  const changed=checked(await admin.from('interactions').select('id').eq('slug','commission-europeenne-propose-lois-short').single());
  const old=await solution(changed.id,'e2e-v2');assert.equal(old.interaction_type,'short_answer');
  const presentation=checked(await admin.rpc('present_question_v2',{p_actor_id:userId,p_interaction_id:changed.id}));
  activate('e2e-v2',release);
  const graded=await post('/api/attempts',{interactionId:changed.id,presentationId:presentation.presentationId,answerPayload:answer(old)});
  assert.equal(graded.isCorrect,true);assert.equal(graded.explanation,old.explanation);
  assert.deepEqual(await post('/api/mission-runs/questions',{missionRunId:expressRunId}),before);
  check('V3 rollback/restoration: suspended Express questions stable, V2 short answer graded after V3 QCM reactivation');
}
