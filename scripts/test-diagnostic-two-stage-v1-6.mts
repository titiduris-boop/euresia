import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fixture, tables, state, admin, request, type Row } from './test-support/session-memory.mts';
import { knowledgeEquivalenceKeyV1_6 as key, KNOWLEDGE_EQUIVALENCE_GROUPS as groups } from '../lib/learning/knowledge-equivalence-registry-v1-6.ts';
const { POST: start } = await import('../app/api/diagnostic/start/route.ts');
const { POST: submit } = await import('../app/api/attempts/route.ts');
const { getAnalysisResultV1_6: readResult } = await import('../lib/learning/diagnostic-two-stage-v1-6.ts');
const originalRpc = admin.rpc.bind(admin);
let serial = 0;
// Persisted transport contract. Actual locks, permissions and SQL invariants are
// covered separately by the disposable PostgreSQL suite, not this mock.
Object.defineProperty(admin, 'rpc', { value: (name: string, p: Row) => {
  const result = (data: unknown = null, error: unknown = null) => Promise.resolve({ data: structuredClone(data), error });
  if (name === 'ensure_diagnostic_run_v1_6') {
    const own = tables.diagnostic_runs.filter(r => r.user_id === p.p_actor_id);
    const active = own.find(r => r.status === 'in_progress');
    if (active && active.analysis_kind !== p.p_kind) return result(null, {message:'Other active stage'});
    const previous = own.find(r => r.analysis_kind === p.p_kind || p.p_kind === 'initial' && r.analysis_kind === 'legacy_initial' && r.status === 'completed');
    if (active || previous) return result(active ?? previous);
    const parent = own.find(r => r.status === 'completed' && ['initial','legacy_initial'].includes(String(r.analysis_kind)));
    if (p.p_kind === 'deep' && !parent) return result(null, {message:'Initial required'});
    const run = {id:`analysis-${++serial}`,user_id:p.p_actor_id,status:'in_progress',analysis_kind:p.p_kind,initial_run_id:p.p_kind==='deep'?parent!.id:null,target_question_count:p.p_kind==='deep'?30:10};
    tables.diagnostic_runs.push(run); return result(run);
  }
  if (name === 'persist_diagnostic_plan_v1_6') {
    const run = tables.diagnostic_runs.find(r => r.id === p.p_run_id && r.user_id === p.p_actor_id);
    if (!run) return result(null,{message:'Owner required'});
    const existing = tables.diagnostic_items.filter(i => i.diagnostic_run_id === run.id);
    if (existing.length) return result(existing.length);
    const plan = p.p_plan as Row[]; assert.equal(plan.length,run.target_question_count);
    tables.diagnostic_items.push(...plan.map(i=>({id:`item-${++serial}`,diagnostic_run_id:run.id,status:'pending',...i})));
    return result(plan.length);
  }
  if (name === 'complete_diagnostic_run_v1_6') {
    const run = tables.diagnostic_runs.find(r=>r.id===p.p_run_id && r.user_id===p.p_actor_id)!;
    if (run.status === 'completed') return result(run.completed_at);
    assert.equal(tables.diagnostic_items.filter(i=>i.diagnostic_run_id===run.id && i.status==='answered').length,run.target_question_count);
    const history = tables.user_rating_history.filter(r=>r.user_id===p.p_actor_id && r.source_diagnostic_run_id===run.id);
    assert.ok(history.some(r=>r.rating_scope==='global'));
    Object.assign(run,{status:'completed',completed_at:'2026-10-09T12:00:00Z',result_snapshot:history.map(r=>({scope:r.rating_scope,domainId:r.domain_id,rating:r.rating,confidence:r.confidence,evidenceCount:r.evidence_count,estimateStatus:r.estimate_status}))});
    return result(run.completed_at);
  }
  return originalRpc(name,p);
} });
function seed() {
  fixture(); tables.diagnostic_runs=[]; tables.diagnostic_items=[]; tables.user_knowledge_states=[];
  tables.domains=Array.from({length:7},(_,i)=>({id:`d${i}`,name:`Domaine ${i}`,sort_order:i,is_active:true}));
  tables.themes=tables.domains.map(d=>({id:`t${d.id}`,domain_id:d.id}));
  tables.chapters=tables.domains.map(d=>({id:`c${d.id}`,theme_id:`t${d.id}`}));
  tables.knowledge_nodes=tables.domains.flatMap(d=>Array.from({length:12},(_,i)=>({id:`n${d.id}-${i}`,slug:`n${d.id}-${i}`,chapter_id:`c${d.id}`,importance:3,base_difficulty:i%5+1,validation_status:'validated'})));
  tables.interactions=tables.knowledge_nodes.map(n=>({id:`q${n.id}`,knowledge_node_id:n.id,interaction_type:'short_answer',base_difficulty:n.base_difficulty,validation_status:'validated',prompt:'Question publique',public_payload:{}}));
  tables.interaction_solutions=tables.interactions.map(i=>({interaction_id:i.id,solution_payload:{accepted_answers:['mitochondrie'],typo_tolerant_answers:['mitochondrie'],answer_kind:'term'},explanation:'Forme attendue : mitochondrie.'}));
}
const startKind = async (kind='initial') => {const r=await start(request({kind}));assert.equal(r.status,200,await r.clone().text());return r.json();};
const bodyFor = (s: {diagnosticRunId:string;item:{id:string;interaction:{id:string}}}, value='mitocondrie')=>({interactionId:s.item.interaction.id,diagnosticRunId:s.diagnosticRunId,diagnosticItemId:s.item.id,answerPayload:{value}});
async function finish(kind:string, count:number) {
  for(let i=0;i<count;i++){const s=await startKind(kind);const r=await submit(request(bodyFor(s,i%3?'mitocondrie':'incorrect')));assert.equal(r.status,200,await r.clone().text());}
}
seed(); assert.equal((await start(request({kind:'deep'}))).status,503,'Deep requires initial completion');
const concurrent=await Promise.all([startKind(),startKind()]);
assert.equal(concurrent[0].item.id,concurrent[1].item.id);assert.equal(tables.diagnostic_runs.length,1);assert.equal(tables.diagnostic_items.length,10);
assert.equal(new Set(tables.diagnostic_items.map(i=>i.domain_id)).size,7);
assert.ok(new Set(tables.diagnostic_items.map(i=>i.target_difficulty)).size>1,'Initial difficulty is varied');
assert.ok(tables.diagnostic_items.every(i=>Number(i.target_difficulty)<=2),'All new initial questions are beginner friendly');
assert.doesNotMatch(JSON.stringify(concurrent),/accepted_answers|typo_tolerant_answers|mitochondrie|solution_payload/);
const savedPlan=structuredClone(tables.diagnostic_items);
assert.equal((await submit(request(bodyFor(concurrent[0],'   ')))).status,400);assert.equal(tables.attempts.length,0);
const submitted=await Promise.all([submit(request(bodyFor(concurrent[0]))),submit(request(bodyFor(concurrent[0])))]);
assert.ok(submitted.every(r=>r.status===200));assert.equal(tables.attempts.length,1,'Concurrent submissions persist once');
const retry=await (await submit(request(bodyFor(concurrent[0],'wrong')))).json();assert.equal(retry.isCorrect,true);assert.equal(retry.attemptCreated,false);
const resumed=await startKind();assert.equal(resumed.item.position,2);assert.equal(tables.diagnostic_items.length,savedPlan.length);
state.failTable='knowledge_nodes';assert.equal((await start(request({kind:'initial'}))).status,200,'Persisted question survives catalogue read outage');state.failTable='';
await finish('initial',9);assert.equal((await startKind()).completed,true);
const firstSnapshot=structuredClone(tables.diagnostic_runs[0].result_snapshot);assert.ok(firstSnapshot);
const firstRefs=tables.diagnostic_items.map(i=>{const q=tables.interactions.find(q=>q.id===i.interaction_id)!;const n=tables.knowledge_nodes.find(n=>n.id===q.knowledge_node_id)!;return key({knowledgeNodeId:String(n.id),knowledgeNodeSlug:String(n.slug)});});
const deep=await startKind('deep');assert.equal(deep.targetQuestionCount,30);
const deepItems=tables.diagnostic_items.filter(i=>i.diagnostic_run_id===deep.diagnosticRunId);assert.equal(deepItems.length,30);assert.equal(new Set(deepItems.map(i=>i.domain_id)).size,7);
const allKeys=tables.diagnostic_items.map(i=>{const q=tables.interactions.find(q=>q.id===i.interaction_id)!;const n=tables.knowledge_nodes.find(n=>n.id===q.knowledge_node_id)!;return key({knowledgeNodeId:String(n.id),knowledgeNodeSlug:String(n.slug)});});
assert.equal(new Set(allKeys).size,40);assert.equal(firstRefs.length,10);
await finish('deep',29);
const last=await startKind('deep'); state.failTable='user_rating_history';
assert.equal((await submit(request(bodyFor(last)))).status,500,'Finalization outage does not erase last answer');
assert.equal(tables.attempts.length,40);state.failTable='';
assert.equal((await startKind('deep')).completed,true,'Resume repairs finalization without answering again');
assert.equal(tables.attempts.length,40);assert.deepEqual(tables.diagnostic_runs[0].result_snapshot,firstSnapshot);
const initialResult=await readResult('initial');assert.equal(initialResult!.totalCount,10);
assert.equal((await readResult('deep'))!.totalCount,40);
tables.user_global_ratings[0].rating=999;assert.deepEqual(await readResult('initial'),initialResult,'Result ignores later mutable rating cache');
const attemptsBefore=structuredClone(tables.attempts);const finalRetry=await submit(request(bodyFor(deep,'wrong')));assert.equal(finalRetry.status,200);assert.deepEqual(tables.attempts,attemptsBefore);
assert.equal(tables.xp_events.length,0);assert.equal(tables.streak_events.length,0);assert.equal(state.rpcCalls,0,'Diagnostics grant no mission XP');
state.user={id:'other'};assert.equal((await submit(request(bodyFor(deep)))).status,404,'Cannot submit another player item');state.user=null;assert.equal((await start()).status,401);
seed();tables.diagnostic_runs=[{id:'old-active',user_id:'player',analysis_kind:'legacy_initial',status:'in_progress',target_question_count:7}];
tables.diagnostic_items=tables.domains.map((d,index)=>({id:`old-question-${index}`,diagnostic_run_id:'old-active',interaction_id:`qnd${index}-0`,domain_id:d.id,position:index+1,status:'pending'}));
const historicalIds=tables.diagnostic_items.map(i=>i.id);assert.equal((await startKind()).targetQuestionCount,7);
await finish('initial',7);assert.equal(tables.diagnostic_runs[0].status,'completed');assert.equal(tables.diagnostic_runs[0].target_question_count,7);
assert.deepEqual(tables.diagnostic_items.map(i=>i.id),historicalIds,'Old questions are never replaced');
assert.equal((await readResult('initial'))!.totalCount,7);
const legacyDeep=await startKind('deep');assert.equal(legacyDeep.targetQuestionCount,30);await finish('deep',30);assert.equal((await readResult('deep'))!.totalCount,37,'Legacy players get seven original + thirty new answers');
seed();tables.diagnostic_runs=[{id:'old',user_id:'player',analysis_kind:'legacy_initial',status:'completed',target_question_count:7,completed_at:'2026-10-01'}];
assert.equal((await startKind()).completed,true);assert.equal(tables.diagnostic_runs.length,1,'No forced repeat onboarding');assert.equal((await startKind('deep')).targetQuestionCount,30);
seed();tables.interactions=tables.interactions.slice(0,29);tables.interaction_solutions=tables.interaction_solutions.slice(0,29);
assert.equal((await start(request({kind:'initial'}))).status,503,'Incomplete domain coverage fails safely');assert.equal(tables.diagnostic_items.length,0);
seed();tables.diagnostic_runs.push({id:'abandoned',user_id:'player',status:'abandoned',analysis_kind:'legacy_initial',target_question_count:7});
groups.forEach((g,index)=>g.members.forEach((member,side)=>{
 const id=member.knownNodeIds[0],question=`000-alias-${index}-${side}`;
 tables.knowledge_nodes.push({id,slug:member.slug,chapter_id:`cd${index}`,importance:3,base_difficulty:2,validation_status:'validated'});
 tables.interactions.push({id:question,knowledge_node_id:id,interaction_type:side?'short_answer':'qcm',base_difficulty:2,validation_status:'validated',prompt:'Question publique',public_payload:{}});
 tables.interaction_solutions.push({interaction_id:question,solution_payload:{accepted_answers:['answer']},explanation:'Private'});
 if(!side)tables.diagnostic_items.push({id:`old-item-${index}`,diagnostic_run_id:'abandoned',interaction_id:question,status:index?'pending':'skipped'});
}));
const filtered=await startKind();assert.ok(tables.diagnostic_items.filter(i=>i.diagnostic_run_id===filtered.diagnosticRunId).every(i=>!String(i.interaction_id).includes('alias')),'New initial route excludes aliases reserved in interrupted legacy histories');
const migration=readFileSync('supabase/migrations/20261009160000_diagnostic_two_stage_v1_6.sql','utf8');
for(const g of groups)for(const member of g.members){assert.ok(migration.includes(member.slug));assert.ok(migration.includes(member.knownNodeIds[0]));}
assert.match(migration,/security definer set search_path=''/i);assert.match(migration,/pg_advisory_xact_lock/);assert.match(migration,/revoke all on function[\s\S]+authenticated/);
assert.match(migration,/Previously reserved knowledge/);assert.match(migration,/completed.*result_snapshot|result_snapshot.*completed/s);
seed();
const firstAccount=await startKind();
const firstAccountQuestions=tables.diagnostic_items.map(i=>i.interaction_id);
const repeatAccount=await startKind();
assert.equal(repeatAccount.item.id,firstAccount.item.id,'Unanswered plan stays stable for same account');
seed();
state.user={id:'new-player-002'};
const secondAccount=await startKind();
const secondAccountQuestions=tables.diagnostic_items.map(i=>i.interaction_id);
assert.equal(secondAccount.targetQuestionCount,10);
assert.notDeepEqual(firstAccountQuestions,secondAccountQuestions,'Different accounts get different onboarding questions');
assert.ok(tables.diagnostic_items.every(i=>Number(i.target_difficulty)<=2));
console.log('PASS V1.6 two-stage HTTP: 10+30 SHORT_ANSWER, 7 domains, varied difficulty, persisted resume, concurrent starts/submits, blank rejection, first verdict, immutable results, ownership, legacy onboarding, insufficient content and registry parity');
