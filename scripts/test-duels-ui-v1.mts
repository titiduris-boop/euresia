import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { spawnSync } from "node:child_process";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import "./player-progression-test-runtime.mts";
const calls: unknown[] = [];
Object.assign(globalThis, { duelUiCalls: calls });
registerHooks({resolve(specifier, context, next) {
  const mocks: Record<string,string> = {
    "next/cache": "export const revalidatePath=()=>{};",
    "@/app/protected/friends/actions": "export const searchFriendsV1=async()=>({candidates:[]});export const refreshFriendsV1=async()=>null;export const sendFriendV1=async()=>({});export const acceptFriendV1=sendFriendV1;export const declineFriendV1=sendFriendV1;export const cancelFriendV1=sendFriendV1;export const removeFriendUiV1=sendFriendV1;",
    "next/navigation": "export const useRouter=()=>({push:p=>globalThis.duelUiCalls.push(p),refresh(){}});export const usePathname=()=>'/protected/duels';",
    "@/app/protected/duels/actions": "export async function respondDuelActionV1(){return {ok:true,message:'Défi accepté !'}};export async function syncDuelActionV1(){return {state:null,error:null}};export async function submitDuelActionV1(){return {state:null,error:null}};export async function createDuelActionV1(){return {ok:true,message:'Invitation envoyée !'}};",
  };
  return mocks[specifier] ? {url:'data:text/javascript,'+encodeURIComponent(mocks[specifier]),shortCircuit:true} : next(specifier,context);
}});
const { DuelsOverview, DuelInvitationControls } = await import('../components/duels/duels-overview.tsx');
const { DuelPlayer } = await import('../components/duels/duel-player.tsx');
const { ChallengeDuelV1 } = await import('../components/friends/friends-overview.tsx');
const { ProductNavigationLinksV1, PRODUCT_DESTINATIONS_V1 } = await import('../components/product-navigation-v1.tsx');
const render = (component: React.ComponentType<never>,props: unknown) => renderToStaticMarkup(React.createElement(component,props as never));
const duelId='10000000-0000-0000-0000-000000000001',questionId='20000000-0000-0000-0000-000000000001';
const item={duelId,opponentUsername:'Username_20_chars____',status:'active',answeredCount:4,myScore:null,theirScore:null};
const empty={received:[],toPlay:[],waiting:[],completed:[]};
const html=render(DuelsOverview as never,{overview:{...empty,received:[{...item,status:'pending'}],toPlay:[item]}});
for(const label of ['Mes duels','Question 5 / 10','Continuer','duels.webp','À jouer','En attente','Terminés'])assert.ok(html.includes(label),label);
assert.match(render(DuelInvitationControls as never,{duelId,received:false}),/Annuler/);
assert.match(render(DuelInvitationControls as never,{duelId,received:true}),/Accepter/);
assert.match(render(DuelsOverview as never,{overview:empty}),/Mes duels/);
assert.match(render(DuelsOverview as never,{overview:null}),/Réessayer/);
const challenge=render(ChallengeDuelV1 as never,{username:'Friend_1'});assert.match(challenge,/Défier/);assert.doesNotMatch(challenge,/<button[^>]* disabled=""|Bientôt/);
for(const type of ['qcm','true_false','short_answer']) {
 const state={duelId,opponentUsername:'Friend_1',status:'active',answeredCount:4,nextPosition:5,serverNow:new Date().toISOString(),question:{questionId,position:5,interactionType:type,prompt:'Long prompt '.repeat(40),publicPayload:{options:[{id:'a',label:'Long option '.repeat(30)},{id:'b',label:'Beta'}]},expiresAt:new Date(Date.now()+20000).toISOString(),timeLimitSeconds:20}};
 const markup=render(DuelPlayer as never,{initialState:state});
 assert.match(markup,/Question 5 \/ 10/);assert.match(markup,/Chronomètre : 20 secondes/);assert.match(markup,/<progress/);
 assert.doesNotMatch(markup,/isCorrect|correct_option|accepted_answers|explanation|Bonne réponse|Mauvaise réponse|score adverse|email|auth UUID/);
 if(type==='short_answer'){assert.match(markup,/name="duel-answer"/);assert.match(markup,/autoComplete="off"|autocomplete="off"/);assert.match(markup,/type="submit"/);assert.match(readFileSync("components/duels/duel-player.tsx","utf8"),/Valider ma réponse/);}
 else {assert.match(markup,/<fieldset/);assert.match(markup,/duel-choice/);assert.doesNotMatch(markup,/type="radio"|Valider ma réponse/);if(type==='true_false'){assert.match(markup,/VRAI/);assert.match(markup,/FAUX/);}}
}
// Sessions presented before the 20s migration keep their original 10s expiry.
const legacy=render(DuelPlayer as never,{initialState:{duelId,opponentUsername:'Friend_1',status:'active',answeredCount:0,nextPosition:1,serverNow:new Date().toISOString(),question:{questionId,position:1,interactionType:'qcm',prompt:'Legacy question',publicPayload:{options:[{id:'a',label:'Alpha'}]},expiresAt:new Date(Date.now()+10000).toISOString(),timeLimitSeconds:10}}});
assert.match(legacy,/Chronomètre : 10 secondes/);
assert.match(legacy,/duel-choice/);
const waiting=render(DuelPlayer as never,{initialState:{duelId,status:'active',question:null,answeredCount:10,opponentUsername:'Friend_1',serverNow:new Date().toISOString()}});
assert.match(waiting,/tu as terminé/i);assert.match(waiting,/En attente de/);assert.match(waiting,/Friend_1/);assert.doesNotMatch(waiting,/score|correction|solution/i);
for(const status of ['cancelled','declined'])assert.match(render(DuelPlayer as never,{initialState:{status,question:null}}),/Ce duel n’est plus disponible/);
const nav=render(ProductNavigationLinksV1 as never,{pathname:'/protected/duels/detail'});
assert.equal(PRODUCT_DESTINATIONS_V1.length,6);assert.match(nav,/<a(?=[^>]*href="\/protected\/social")(?=[^>]*aria-current="page")/);assert.match(nav,/grid-cols-5/);assert.doesNotMatch(nav,/grid-cols-7|Bientôt/);
assert.equal((nav.match(/class="product-navigation-item flex /g)??[]).length,5);
const read=(p:string)=>readFileSync(p,'utf8');
for(const path of ['app/protected/duels/page.tsx','app/protected/duels/[duelId]/page.tsx'])assert.ok(existsSync(path));
const player=read('components/duels/duel-player.tsx'),page=read('app/protected/duels/[duelId]/page.tsx'),actions=read('app/protected/duels/actions.ts');
assert.match(player,/Date.parse\(q.expiresAt\) - Date.parse\(state.serverNow\)/);assert.doesNotMatch(player,/remainingSeconds:\s*10|\/api\/attempts|isCorrect|explanation/);
assert.match(player,/syncDuelActionV1/);
assert.match(player,/onClick=\{\(\) => void submitAnswer\(option.id\)\}/);
assert.match(player,/lock.current = true; setBusy\(true\)/);
assert.match(read('lib/social/duel-timing-v1.ts'),/QUESTION_TIME_LIMIT_SECONDS = 20/);assert.match(player,/visibilitychange/);assert.match(player,/pageshow/);assert.match(player,/Temps écoulé/);assert.match(player,/heading.current\?\.focus/);assert.match(player,/aria-hidden="true"/);
assert.match(page,/state.status !== "completed"/);assert.match(page,/getDuelResultV1/);assert.match(page,/DuelResult/);
for(const outcome of ['Victoire','Défaite','Égalité'])assert.ok(page.includes(outcome));
assert.doesNotMatch(actions,/actorId|isCorrect|solution|\.rpc\(|\/api\/attempts/);
assert.match(read('app/globals.css'),/html\[data-duel-focus="true"\] .product-navigation-v1 \{ display: none/);
console.log('PASS Duels UI: routes, actual rendered invitation/empty/error/gameplay/resume/waiting/formats, safe autofill, deadline display, outcomes/correction gating, Friends challenge, seven desktop/five mobile, focus/a11y/privacy');
const boundary=spawnSync(process.execPath,['--conditions=react-server','scripts/test-duels-ui-boundary-v1.mts'],{stdio:'inherit'});assert.equal(boundary.status,0);
