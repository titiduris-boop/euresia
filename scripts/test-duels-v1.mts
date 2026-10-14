import assert from 'node:assert/strict';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { validateAnswer, normalizeAnswer } from '../lib/learning/answer-validation-v1.ts';
const previous = execFileSync('git', ['show', '695b05d:app/api/attempts/route.ts'], {encoding:'utf8'});
const source = previous.slice(previous.indexOf('function normalizeAnswer('), previous.indexOf('// =========================================================\n// POST'));
const oldValidate = new Function(stripTypeScriptTypes(source) + ';return validateAnswer;')() as typeof validateAnswer;
const cases: [string, Record<string,unknown>, Record<string,unknown>, boolean][] = [
 ['qcm',{selected_option:'a'},{correct_option_id:'a'},true],['qcm',{selected_option:'b'},{correct_option_id:'a'},false],
 ['true_false',{value:true},{value:true},true],['true_false',{value:false},{value:true},false],
 ['short_answer',{value:'  ÉCOLE   de\tPARIS  '},{accepted_answers:['école de Paris']},true],
 ['short_answer',{value:'ecole de paris'},{accepted_answers:['École de Paris']},true],
 ['short_answer',{value:'wrong'},{accepted_answers:['école de Paris']},false],
];
for(const [type,answer,solution,expected] of cases) { assert.equal(validateAnswer(type,answer,solution),expected); assert.equal(oldValidate(type,answer,solution),expected); }
assert.equal(normalizeAnswer('  À  ÉCOLE \n '),'a ecole');
const payloads = [{},{value:true},{value:false},{value:1},{value:' École  DE Paris '},{value:null},{selected_option:'a'},{selected_option:'A'},{correct_option_id:'a'},{accepted_answers:['Ecole de Paris',4]},{accepted_answers:'bad'}];
for(const type of ['qcm','true_false','short_answer','unknown']) for(const answer of payloads) for(const solution of payloads) assert.equal(validateAnswer(type,answer,solution),oldValidate(type,answer,solution));
// Duel entry points stay on their dedicated server actions and never use Learning attempts.
const duelEntryPoints = ['app/protected/duels/actions.ts','components/duels/duels-overview.tsx','components/duels/duel-player.tsx','components/duels/duel-result.tsx'];
for(const file of duelEntryPoints) assert.doesNotMatch(readFileSync(file,'utf8'),/\/api\/attempts/);
const actorId='00000000-0000-0000-0000-000000000001', duelId='10000000-0000-0000-0000-000000000001',questionId='20000000-0000-0000-0000-000000000001';
const state = { user:{id:actorId} as {id:string}|null, error:null as unknown, data:{} as unknown, calls:[] as {name:string,args:Record<string,unknown>}[], context:{interactionType:'qcm',solution:{correct_option_id:'a'}} };
Object.assign(globalThis,{duelsTestState:state});
registerHooks({resolve(specifier,context,next) {
 if(specifier==='server-only') return {url:'data:text/javascript,export {};',shortCircuit:true};
 if(specifier==='@/lib/learning/answer-validation-v1') return {url:new URL('../lib/learning/answer-validation-v1.ts',import.meta.url).href,shortCircuit:true};
 if(specifier==='@/lib/auth/request-user-v1') return {url:'data:text/javascript,'+encodeURIComponent('export async function getRequestUserV1(){return {data:{user:globalThis.duelsTestState.user},error:null}}'),shortCircuit:true};
 if(specifier==='@/lib/supabase/admin') return {url:'data:text/javascript,'+encodeURIComponent(`export function createAdminClient(){return {rpc:async(name,args)=>{const s=globalThis.duelsTestState;s.calls.push({name,args});return {data:name==='get_duel_answer_context_v1'?s.context:s.data,error:s.error}}}}`),shortCircuit:true};
 return next(specifier,context);
}});
const d=await import('../lib/social/duels-v1.ts');
const secret = {auth_uuid:actorId,email:'PRIVATE',solution_payload_snapshot:{secret:'PRIVATE'},explanation:'PRIVATE',opponentAnswer:'PRIVATE',is_correct:true};
state.data={duelId,opponentUsername:'Player_2',serverNow:new Date().toISOString(),status:'active',answeredCount:4,nextPosition:5,...secret,question:{questionId,expiresAt:new Date(Date.now()+20000).toISOString(),timeLimitSeconds:20,position:5,interactionType:'qcm',prompt:'Question',...secret,publicPayload:{...secret,options:[{id:'a',label:'Alpha',...secret}]}}};
const play=await d.getDuelPlayStateV1(duelId);
assert.equal(play.nextPosition,5); assert.equal(play.question?.timeLimitSeconds,20); assert.doesNotMatch(JSON.stringify(play),/PRIVATE|00000000-0000-0000-0000-000000000001|solution|explanation|is_correct|opponentAnswer/);
state.data={recorded:true,...secret};
assert.deepEqual(await d.submitDuelAnswerV1(duelId,questionId,{selected_option:'a',p_actor_id:'forged',isCorrect:false}),{recorded:true});
assert.equal(state.calls.at(-1)?.args.p_is_correct,true); assert.equal(state.calls.at(-1)?.args.p_actor_id,actorId);
assert.deepEqual(await d.submitDuelAnswerV1(duelId,questionId,{selected_option:'b'}),{recorded:true}); assert.equal(state.calls.at(-1)?.args.p_is_correct,false);
state.data={received:[{duelId,opponentUsername:'Player_2',status:'pending',answeredCount:0,...secret}],toPlay:[],waiting:[],completed:[],...secret};
assert.doesNotMatch(JSON.stringify(await d.getDuelsOverviewV1()),/PRIVATE|00000000-0000-0000-0000-000000000001/);
state.data={duelId,challengerUsername:'Player_1',opponentUsername:'Player_2',myRole:'challenger',challengerScore:7,opponentScore:7,...secret,questions:Array.from({length:10},(_,i)=>({position:i+1,interactionType:'qcm',prompt:'Question',publicPayload:{options:[{id:'a',label:'Alpha'}]},ownAnswer:{selected_option:'a'},correctAnswer:{correct_option_id:'a',auth_uuid:actorId},explanation:'Correction',auth_uuid:actorId}))};
assert.equal((await d.getDuelResultV1(duelId)).winner,'draw'); assert.doesNotMatch(JSON.stringify(await d.getDuelResultV1(duelId)),/00000000-0000-0000-0000-000000000001|PRIVATE/);
for(const [fn,expected] of [[d.acceptDuelV1,'active'],[d.declineDuelV1,'declined'],[d.cancelDuelV1,'cancelled']] as const){state.data=expected;assert.equal(await fn(duelId),expected);}
state.data={duelId,status:'pending',...secret};assert.deepEqual(await d.createDuelV1('Player_2'),{duelId,status:'pending'});
// Controlled malformed inputs: local guards or private-context format checks; no submit RPC.
state.data={recorded:true};
const controlled=(error: unknown)=>error instanceof Error && error.message==='Action Duel indisponible ou non autorisée.';
for(const call of [
 ()=>d.acceptDuelV1('bad-uuid'),()=>d.getDuelPlayStateV1('bad-uuid'),
 ()=>d.submitDuelAnswerV1('bad-uuid',questionId,{selected_option:'a'}),
 ()=>d.submitDuelAnswerV1(duelId,'bad-uuid',{selected_option:'a'}),
 ...[-1,2147483648,Number.MAX_VALUE,NaN,1.5].map(time=>()=>d.submitDuelAnswerV1(duelId,questionId,{selected_option:'a'},time)),
 ()=>d.submitDuelAnswerV1(duelId,questionId,null as never),
 ()=>d.submitDuelAnswerV1(duelId,questionId,[] as never),
 ()=>d.submitDuelAnswerV1(duelId,questionId,{value:BigInt(1)}),
]) {const n=state.calls.length;await assert.rejects(call,controlled);assert.equal(state.calls.length,n);}
for(const [type,answer] of [['qcm',{}],['qcm',{selected_option:42}],['true_false',{value:'true'}],['short_answer',{value:42}]] as const){
 state.context={interactionType:type,solution:{correct_option_id:'a'}};
 const n=state.calls.length;await assert.rejects(()=>d.submitDuelAnswerV1(duelId,questionId,answer),controlled);
 assert.equal(state.calls.length,n+1);assert.equal(state.calls.at(-1)?.name,'get_duel_answer_context_v1');
}
for(const position of [0,11]) {
 state.data={duelId,opponentUsername:'Player_2',status:'active',answeredCount:0,nextPosition:1,question:{questionId,position,interactionType:'qcm',prompt:'x',publicPayload:{options:[]}}};
 await assert.rejects(()=>d.getDuelPlayStateV1(duelId),controlled);
}
state.context={interactionType:'qcm',solution:{correct_option_id:'a'}};
state.error={message:'RAW SQL / stack trace / private solution'};
await assert.rejects(()=>d.submitDuelAnswerV1(duelId,questionId,{selected_option:'a'}),controlled);state.error=null;
// The private context is never exported, imported by a Client Component, or reexported elsewhere.
const duelSource=readFileSync('lib/social/duels-v1.ts','utf8');
assert.match(duelSource,/import "server-only"/);assert.doesNotMatch(duelSource,/export.*get_duel_answer_context/);
const consumers=execFileSync('rg',['-l','duels-v1|get_duel_answer_context_v1|submit_duel_answer_v1','app','components','lib'],{encoding:'utf8'}).trim().split('\n');
for(const file of consumers){const source=readFileSync(file,'utf8');if(source.includes('\"use client\"'))assert.match(source,/import type .*duels-v1/);}
console.log('Controlled malformed UUIDs/time/payload/formats, SQL error redaction, server-only boundary passed (UI imports types only)');
state.user=null;
for(const fn of [()=>d.createDuelV1('Player_2'),()=>d.acceptDuelV1(duelId),()=>d.declineDuelV1(duelId),()=>d.cancelDuelV1(duelId),()=>d.getDuelsOverviewV1(),()=>d.getDuelPlayStateV1(duelId),()=>d.getDuelResultV1(duelId),()=>d.submitDuelAnswerV1(duelId,questionId,{})]){const n=state.calls.length;await assert.rejects(fn());assert.equal(state.calls.length,n);}
for(const file of ['lib/social/duels-v1.ts','supabase/migrations/20261005170000_duels_v1.sql']) {
 const text=readFileSync(file,'utf8'); assert.doesNotMatch(text,/\b(attempts|user_knowledge_states|league_point_events|xp_events|streak_events|user_streaks|user_global_ratings|user_domain_ratings|user_rating_history|ensure_express_session_league_points_v1|rebuildKnowledgeRating|rebuildKnowledgeState|\/api\/attempts)\b/);
}
console.log('Duels TS: historical Attempts/Mission/Diagnostic validator equivalence (484 cases + explicit cases); authenticated actor; private context; public nested allowlists; zero learning imports/calls passed');
