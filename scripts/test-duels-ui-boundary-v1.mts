import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import "./player-progression-test-runtime.mts";
import React from "react";
import { renderToReadableStream, registerClientReference } from "next/dist/compiled/react-server-dom-webpack/server.node.js";
const actorId='12345678-1234-1234-1234-123456789012',duelId='10000000-0000-0000-0000-000000000001',questionId='20000000-0000-0000-0000-000000000001';
const privateFields={auth_uuid:actorId,email:'private@example.com',solution_payload_snapshot:{correct_option:'PRIVATE_SOLUTION'},explanation:'PRIVATE_EXPLANATION',is_correct:true,opponentAnswer:'PRIVATE_OPPONENT',service_role:'PRIVATE_SERVICE'};
const active={duelId,opponentUsername:'Player_2',status:'active',answeredCount:4,nextPosition:5,serverNow:new Date().toISOString(),...privateFields,question:{questionId,position:5,interactionType:'qcm',prompt:'Public prompt',publicPayload:{options:[{id:'a',label:'Alpha',...privateFields}],...privateFields},expiresAt:new Date(Date.now()+10000).toISOString(),...privateFields}};
const overview={received:[{duelId,opponentUsername:'Player_2',status:'pending',answeredCount:0,...privateFields}],toPlay:[],waiting:[],completed:[],...privateFields};
const state={user:{id:actorId} as {id:string}|null,error:false,play:active,calls:[] as {name:string,args:Record<string,unknown>}[],revalidated:[] as string[]};
Object.assign(globalThis,{duelsReact:React,duelsBoundary:state,duelsRawOverview:overview,duelClient:registerClientReference(()=>{},'duel-player','DuelPlayer'),overviewClient:registerClientReference(()=>{},'duels-overview','DuelsOverview')});
registerHooks({resolve(specifier,context,next){
 const mocks:Record<string,string>={
  'next/link':`const React=globalThis.duelsReact;export default function Link({children,...props}){return React.createElement('a',props,children)}`,
  'next/image':`const React=globalThis.duelsReact;export default function Image(props){return React.createElement('img',props)}`,
  '@/lib/auth/request-user-v1':`export async function getRequestUserV1(){return {data:{user:globalThis.duelsBoundary.user},error:null}}`,
  '@/lib/supabase/admin':`export function createAdminClient(){return {rpc:async(name,args)=>{const s=globalThis.duelsBoundary;s.calls.push({name,args});return {error:s.error?{message:'SQL duplicate key PRIVATE_SERVICE'}:null,data:name==='get_duel_play_state_v1'?s.play:name==='get_duels_overview_v1'?globalThis.duelsRawOverview:name==='get_duel_answer_context_v1'?{interactionType:'qcm',solution:{correct_option_id:'a'}}:name==='create_duel_v1'?{duelId:'${duelId}',status:'pending'}:name==='submit_duel_answer_v1'?{recorded:true}:name==='accept_duel_v1'?'active':name==='decline_duel_v1'?'declined':'cancelled'}}}}`,
  '@/lib/progression/require-player-entry-v1':'export async function requirePlayerEntryV1(){}',
  '@/components/duels/duel-player':'export const DuelPlayer=globalThis.duelClient;',
  '@/components/duels/duel-result':'export const DuelResult=globalThis.overviewClient;',
  '@/components/duels/duels-overview':'export const DuelsOverview=globalThis.overviewClient;export const DuelInvitationControls=globalThis.overviewClient;',
  'next/cache':'export const revalidatePath=p=>globalThis.duelsBoundary.revalidated.push(p);',
 };
 return mocks[specifier]?{url:'data:text/javascript,'+encodeURIComponent(mocks[specifier]),shortCircuit:true}:next(specifier,context);
}});
const noSecrets=(s:string)=>assert.doesNotMatch(s,/12345678-1234|private@example|PRIVATE_|solution_payload|correct_option|explanation|is_correct|opponentAnswer|service_role|challengerScore|opponentScore/);
const {default:Detail}=await import('../app/protected/duels/[duelId]/page.tsx');
const {default:List}=await import('../app/protected/duels/page.tsx');
const manifest={'duel-player':{id:'duel-player',chunks:[],name:'DuelPlayer'},'duels-overview':{id:'duels-overview',chunks:[],name:'DuelsOverview'}};
const detailStream=await renderToReadableStream(React.createElement(Detail,{params:Promise.resolve({duelId})}),manifest);const detailPayload=await new Response(detailStream).text();noSecrets(detailPayload);assert.match(detailPayload,/Player_2/);
const listStream=await renderToReadableStream(React.createElement(List,{searchParams:Promise.resolve({})}),manifest);const listPayload=await new Response(listStream).text();assert.match(listPayload,/redirect:\/protected\/social/);
const actions=await import('../app/protected/duels/actions.ts');
noSecrets(JSON.stringify(await actions.syncDuelActionV1(duelId)));
const submitted=await actions.submitDuelActionV1(duelId,questionId,{selected_option:'a',actorId:'FORGED',isCorrect:false,expiresAt:'2100-01-01'});
noSecrets(JSON.stringify(submitted));const call=state.calls.findLast(c=>c.name==='submit_duel_answer_v1');
assert.equal(call?.args.p_actor_id,actorId);assert.equal(call?.args.p_is_correct,true);assert.deepEqual(call?.args.p_answer_payload,{selected_option:'a'});
assert.equal((await actions.createDuelActionV1('Player_2')).ok,true);
for(const action of ['accept','decline','cancel'] as const)assert.equal((await actions.respondDuelActionV1(duelId,action)).ok,true);
state.error=true;noSecrets(JSON.stringify(await actions.submitDuelActionV1(duelId,questionId,{selected_option:'a'})));noSecrets(JSON.stringify(await actions.createDuelActionV1('Player_2')));
state.error=false;state.user=null;
for(const call of [()=>actions.syncDuelActionV1(duelId),()=>actions.createDuelActionV1('Player_2'),()=>actions.respondDuelActionV1(duelId,'accept'),()=>actions.submitDuelActionV1(duelId,questionId,{selected_option:'a'})]){const n=state.calls.length;noSecrets(JSON.stringify(await call()));assert.equal(state.calls.length,n);}
console.log('PASS actual RSC list/detail serialization and actual Server Actions: hostile nested fields excluded, authenticated server actor, forged payload stripped, sanitized errors, anonymous rejection');
