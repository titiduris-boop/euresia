import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fixture,tables,state,admin,request} from './test-support/session-memory.mts';
import {validateAnswer} from '../lib/learning/answer-validation-v1.ts';
import {loadContentCatalog} from './content/catalog-v2.mjs';
const {resolveQuestionVersionV2,publicQuestionVersionV2}=await import('../lib/learning/content-version-v2.ts');
const {POST:submit}=await import('../app/api/attempts/route.ts');
const {POST:questions}=await import('../app/api/mission-runs/questions/route.ts');
const {POST:start}=await import('../app/api/mission-runs/start/route.ts');
const originalFlag=process.env.CONTENT_VERSIONING_V2;
process.env.CONTENT_VERSIONING_V2='1';
try {
 fixture();
 const old={release_id:'legacy-v1',interaction_id:'interaction-1-1',knowledge_node_id:'node-1',interaction_type:'qcm',base_difficulty:1,prompt:'Ancienne question',public_payload:{options:[{id:'a',label:'Ancien'},{id:'b',label:'Nouveau'}]},solution_payload:{correct_option_id:'a'},explanation:'Ancienne correction'};
 const next={...old,release_id:'culture-g-v2',prompt:'Nouvelle question',solution_payload:{correct_option_id:'b'},explanation:'Nouvelle correction'};
 tables.interaction_versions_v2=[old,next];
 tables.question_presentations_v2=[{id:'present-old',user_id:'player',interaction_id:old.interaction_id,release_id:'legacy-v1'}, {id:'present-new',user_id:'player',interaction_id:old.interaction_id,release_id:'culture-g-v2'}, {id:'other-player',user_id:'other',interaction_id:old.interaction_id,release_id:'culture-g-v2'}];
 tables.mission_runs=[{id:'old-run',mission_id:'mission-1',user_id:'player',status:'in_progress',started_at:'2026-10-12T10:00:00Z',content_release_id:'legacy-v1'},{id:'new-run',mission_id:'mission-1',user_id:'player',status:'abandoned',started_at:'2026-10-13T10:00:00Z',content_release_id:'culture-g-v2'}];
 const legacy=await start(request({missionId:'mission-1'}));assert.equal(legacy.status,200,'Legacy browser can resume legacy run');
 tables.mission_runs[0].status='abandoned';
 tables.mission_runs[1].status='in_progress';
 const stale=await start(request({missionId:'mission-1'}));assert.equal(stale.status,409,'Old browser cannot resume a V2 run with stale SSR questions');
 const modern=await start(request({missionId:'mission-1',contentProtocolVersion:2}));assert.equal(modern.status,200);
 tables.mission_runs[0].status='in_progress';
 tables.diagnostic_runs=[{id:'old-diagnostic',user_id:'player',content_release_id:'legacy-v1'}];
 Object.assign(tables.interactions[0],{...next,id:old.interaction_id,validation_status:'validated'});
 tables.interaction_solutions=[{interaction_id:old.interaction_id,solution_payload:next.solution_payload,explanation:next.explanation}];
 const client=admin as unknown as Parameters<typeof resolveQuestionVersionV2>[0];
 const resolve=(context:Parameters<typeof resolveQuestionVersionV2>[3])=>resolveQuestionVersionV2(client,'player',old.interaction_id,context);
 assert.equal((await resolve({missionRunId:'old-run'})).prompt,old.prompt);
 assert.equal((await resolve({missionRunId:'new-run'})).prompt,next.prompt);
 assert.equal((await resolve({diagnosticRunId:'old-diagnostic'})).prompt,old.prompt);
 assert.equal((await resolve({})).release_id,'legacy-v1','Untokened old browser never switches to active solutions');
 assert.equal((await resolve({presentationId:'present-new'})).release_id,'culture-g-v2');
 await assert.rejects(resolve({presentationId:'other-player'}));
 await assert.rejects(resolveQuestionVersionV2(client,'other',old.interaction_id,{missionRunId:'old-run'}));
 assert.doesNotMatch(JSON.stringify(publicQuestionVersionV2(next)),/solution|explanation|correct_option/);
 // Real HTTP grader after current solutions have changed: V1 presentation
 // remains right, V2 same answer is wrong, no regrading of an existing attempt.
 for(const [presentationId,expected] of [['present-old',true],['present-new',false]] as const){
  const response=await submit(request({interactionId:old.interaction_id,presentationId,answerPayload:{selected_option:'a'}}));
  assert.equal(response.status,200,await response.clone().text());
  const body=await response.json();assert.equal(body.isCorrect,expected);
  assert.equal(body.explanation,expected?old.explanation:next.explanation);
 }
 assert.deepEqual(tables.attempts.map(a=>[a.is_correct,a.content_release_id]),[[true,'legacy-v1'],[false,'culture-g-v2']]);
 // Mission submission and retry use the run version, even if the active
 // solution says the opposite. The original result and attempt ID win.
 const body={interactionId:old.interaction_id,missionRunId:'old-run',missionStepId:'step-1-1',answerPayload:{selected_option:'a'}};
 const firstResponse=await submit(request(body));assert.equal(firstResponse.status,200);
 const first=await firstResponse.json();assert.equal(first.isCorrect,true);assert.equal(first.explanation,old.explanation);
 const retry=await (await submit(request({...body,answerPayload:{selected_option:'b'}}))).json();
 assert.equal(retry.attemptId,first.attemptId);assert.equal(retry.isCorrect,true);
 const fresh=await (await submit(request({...body,missionRunId:'new-run'}))).json();assert.equal(fresh.isCorrect,false);
 const history=structuredClone(tables.attempts);
 const foreign=await submit(request({interactionId:old.interaction_id,presentationId:'other-player',answerPayload:{selected_option:'b'}}));
 assert.notEqual(foreign.status,200);assert.deepEqual(tables.attempts,history);
 // Missing any version fails closed, rather than falling back to active data.
 tables.interaction_versions_v2=[];
 await assert.rejects(resolve({missionRunId:'old-run'}));
 const unavailable=await questions(request({missionRunId:'old-run'}));assert.equal(unavailable.status,503);
 state.user=null;assert.equal((await questions(request({missionRunId:'old-run'}))).status,401);
 const decisions=JSON.parse(readFileSync('docs/editorial/CULTURE_G_V2_GRADING_DECISIONS.json','utf8'));
 const local=new Map(loadContentCatalog().flatMap(e=>e.content.interactions.map(q=>[q.slug,q])));
 assert.equal(decisions.records.length,92);
 for(const r of decisions.records){
  for(const side of ['before','after']) assert.equal(createHash('sha256').update(JSON.stringify(r[side])).digest('hex'),r[side+'Sha256']);
  const q=local.get(r.slug)!;assert.equal(r.after.prompt,q.prompt);
  assert.deepEqual(r.after.solutionPayload,q.type==='TRUE_FALSE'?{value:q.solution.correct}:q.solution);
  for(const image of [r.before,r.after]) {
   const s=image.solutionPayload;
   const answer=image.type==='qcm'?{selected_option:s.correct_option_id}:image.type==='true_false'?{value:s.value}:{value:s.accepted_answers[0]};
   assert.equal(validateAnswer(image.type,answer,s),true,r.slug+' own version must accept its canonical answer');
  }
 }
 console.log('PASS content versions V2: exact 92 manifests, real HTTP grader, V1/V2 isolation, ownership, public payload, fail-closed, immutable previous results');
} finally {
 if(originalFlag===undefined)delete process.env.CONTENT_VERSIONING_V2;else process.env.CONTENT_VERSIONING_V2=originalFlag;
}
