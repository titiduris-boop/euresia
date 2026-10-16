import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { fixture, state, tables, admin } from "./test-support/session-memory.mts";

registerHooks({
 resolve(specifier,context,next){
  const mocks:Record<string,string>={
   "next/navigation":'export function redirect(path){throw new Error("redirect:"+path)}',
   "next/link":'import React from "react"; export default function Link({children,...props}){return React.createElement("a",props,children)}',
   "next/image":'import React from "react"; export default function Image({src,sizes,loading,...props}){return React.createElement("img",{...props,src})}',
  };
  if(mocks[specifier])return {url:"data:text/javascript,"+encodeURIComponent(mocks[specifier].replace('from "react"', 'from '+JSON.stringify(import.meta.resolve("react")))),shortCircuit:true};
  const url=specifier.startsWith("@/")?new URL("../"+specifier.slice(2),import.meta.url):specifier.startsWith(".")?new URL(specifier,context.parentURL):null;
  if(url&&existsSync(fileURLToPath(url)+".tsx"))return {url:url.href+".tsx",shortCircuit:true};
  return next(specifier,context);
 },
 load(url,context,next){
  if(url.endsWith(".tsx"))return {format:"module",source:ts.transpileModule(readFileSync(fileURLToPath(url),"utf8"),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText,shortCircuit:true};
  return next(url,context);
 }
});
const {loadMissionLabV48}=await import("../lib/admin/mission-lab-v4.ts");
const {RealMissionLabViewV48}=await import("../components/admin/real-mission-lab-v4.tsx");
const {MissionCompletionPreviewV4}=await import("../components/admin/mission-completion-preview-v4.tsx");
const id=(n:number)=>`00000000-0000-4000-8000-${String(n).padStart(12,"0")}`;
const relation={chapter:{theme:{domain:{id:id(100),name:"Sciences",slug:"science"}}}};
const runId=id(1), nodeId=id(10);
const trace:Array<{table:string;columns?:string;filters:Array<[string,unknown]>}>=[];
const originalFrom=admin.from.bind(admin);
admin.from=((table:string)=>{
 const entry={table,columns:undefined as string|undefined,filters:[] as Array<[string,unknown]>};trace.push(entry);
 const query=originalFrom(table);
 return new Proxy(query,{get(target,key){
  if(["insert","update","upsert","delete","rpc"].includes(String(key)))return ()=>{throw Error("Mutation forbidden in read-only lab")};
  const value=Reflect.get(target,key);
  if(typeof value!=="function")return value;
  return (...args:unknown[])=>{
   if(key==="select")entry.columns=args[0] as string;
   if(key==="eq")entry.filters.push([args[0] as string,args[1]]);
   const result=value.apply(target,args);
   return result===target?new Proxy(target,this):result;
  };
 }});
}) as typeof admin.from;
function seed(){
 fixture();trace.length=0;state.user={id:"player"};
 tables.admin_members_v1=[{user_id:"player",role:"owner"}];
 tables.mission_runs=[{id:runId,user_id:"alice",mission_id:id(2),status:"completed",started_at:"2026-01-01T10:00:00Z",completed_at:"2026-01-01T10:01:00Z",correct_answers:2,total_answers:3}];
 tables.missions=[{id:id(2),title:"Une mission réelle",description:"Description actuelle",...relation}];
 tables.profiles=[{id:"alice",username:"Alice",email:"SECRET_EMAIL"},{id:"bob",username:"Bob"}];
 tables.attempts=Array.from({length:3},(_,i)=>({user_id:"alice",mission_run_id:runId,knowledge_node_id:id(10+i),interaction_difficulty:i+1,is_correct:i<2,created_at:"2026-01-01T10:00:30Z",answer_payload:"SECRET_ANSWER"}));
 tables.knowledge_nodes=Array.from({length:3},(_,i)=>({id:id(10+i),title:"Connaissance "+i,base_difficulty:2,importance:3,explanation:"Explication courante",...relation}));
 tables.user_knowledge_states=Array.from({length:3},(_,i)=>({user_id:"alice",knowledge_node_id:id(10+i),mastery:.5,confidence:.8,current_state:"fragile",successful_reviews:1,failed_reviews:2,last_seen_at:"2026-10-15T10:00:00Z",next_review_at:"2026-01-01T00:00:00Z"}));
 tables.user_knowledge_states.push({user_id:"bob",knowledge_node_id:nodeId,mastery:1,confidence:1,current_state:"mastered"});
 tables.attempts.push({user_id:"bob",mission_run_id:runId,knowledge_node_id:id(99),interaction_difficulty:5,is_correct:true});
 tables.xp_events=[{user_id:"alice",mission_run_id:runId,event_type:"mission_completed",amount:50},{user_id:"bob",mission_run_id:runId,event_type:"mission_completed",amount:900}];
}
seed();
for(const user of [null,{id:"outsider"}]){
 state.user=user;await assert.rejects(loadMissionLabV48(runId),/redirect:\/jeu/);
 assert.equal(trace.some(t=>t.table==="mission_runs"),false,"authorization precedes protected queries");
}
seed();
tables.admin_members_v1[0].role="viewer";
await assert.rejects(loadMissionLabV48(runId),/redirect:\/jeu/);
assert.equal(trace.some(t=>t.table==="mission_runs"),false);
seed();
for(const role of ["owner","admin"]){
 tables.admin_members_v1[0].role=role;
 const before=JSON.stringify(tables);const data=await loadMissionLabV48(runId);
 assert.equal(data.status,"ready");assert.equal(JSON.stringify(tables),before,"all tables remain unchanged");
 const selected=data.selected!;
 assert.equal(selected.summary.correct,2);assert.equal(selected.summary.total,3);assert.equal(selected.xp,50);
 assert.equal(selected.attemptsCount,3);assert.equal(selected.evidenceCount,3);assert.equal(selected.knowledge.length,3);
 assert.equal(selected.knowledge[0].mastery,.5);assert.equal(selected.knowledge[0].recommendation,"due");
 assert.equal(selected.feedback.delta,null);assert.equal(selected.feedback.status,"provisional");
 assert.equal(selected.masteryScore,390); // current .5 evidence, never reconstructed from historical 2/3
 assert.deepEqual(selected.knowledge[0].recordedDifficulties,[1]);
 assert.equal(selected.knowledge[0].title,"Connaissance 0");
 assert.ok(selected.observedAt>"2026-01-01");
 const json=JSON.stringify(data);for(const secret of ["SECRET_EMAIL","SECRET_ANSWER","answer_payload","solution_payload","bob","user_id"])assert.ok(!json.includes(secret),secret);
 const html=renderToStaticMarkup(createElement(RealMissionLabViewV48,{data}));
 assert.ok(html.includes("Maîtrise actuelle estimée"));assert.ok(html.includes("Évolution non reconstituable"));assert.ok(!html.includes("Évolution estimée : +"));
 assert.ok(html.includes("Connaissance 0"));assert.ok(html.includes("recommandation expérimentale"));
 assert.ok(html.includes('method="get"'));assert.ok(!html.includes("XP gagnés · exemple"));
 assert.ok(!html.includes("SECRET_ANSWER"));
}
for(const entry of trace.filter(t=>["attempts","xp_events","user_knowledge_states"].includes(t.table))){
 assert.ok(entry.filters.some(([key,value])=>key==="user_id"&&value==="alice"),"every user-owned detail read scoped to selected run owner");
 if(entry.table!=="user_knowledge_states")assert.ok(entry.filters.some(([key,value])=>key==="mission_run_id"&&value===runId));
}
assert.ok(trace.every(t=>t.columns&&!t.columns.includes("*")&&!/answer_payload|solution_payload|email/.test(t.columns)),"explicit safe projections only");
seed();assert.equal((await loadMissionLabV48("bad-id")).status,"invalid");assert.ok(!trace.some(t=>t.table==="mission_runs"));
assert.equal((await loadMissionLabV48(id(999))).status,"invalid");
seed();tables.mission_runs=[];assert.equal((await loadMissionLabV48()).status,"empty");
seed();tables.attempts=[];tables.xp_events=[];
let data=await loadMissionLabV48();assert.equal(data.selected?.xp,null);assert.equal(data.selected?.masteryScore,null);assert.equal(data.selected?.summary.total,3);assert.equal(data.selected?.knowledge.length,0);
let html=renderToStaticMarkup(createElement(RealMissionLabViewV48,{data}));assert.ok(html.includes("XP non disponibles"));assert.ok(html.includes("Estimation en cours"));assert.ok(html.includes("Aucune tentative"));assert.ok(!html.includes('role="meter"'));
seed();tables.xp_events.push({user_id:"alice",mission_run_id:runId,event_type:"mission_completed",amount:10});assert.equal((await loadMissionLabV48()).selected?.xp,null,"ambiguous reward never shown");
seed();tables.knowledge_nodes=[];data=await loadMissionLabV48();assert.equal(data.selected?.masteryScore,null);assert.ok(data.selected?.warnings.length);html=renderToStaticMarkup(createElement(RealMissionLabViewV48,{data}));assert.ok(html.includes("Connaissance indisponible"));assert.ok(!html.includes(nodeId));
seed();tables.user_knowledge_states=tables.user_knowledge_states.map(s=>({...s,confidence:.1}));data=await loadMissionLabV48();html=renderToStaticMarkup(createElement(RealMissionLabViewV48,{data}));assert.ok(html.includes("Estimation en cours"));assert.ok(!html.includes('role="meter"'));assert.ok(!html.includes("390"));
seed();tables.user_knowledge_states=[];assert.equal((await loadMissionLabV48()).selected?.masteryScore,null);
for(const table of ["mission_runs","attempts"]){seed();state.failTable=table;data=await loadMissionLabV48();assert.equal(data.status,"error");assert.equal(data.selected,null);assert.ok(!data.message?.includes("Injected"));}
for(const table of ["knowledge_nodes","user_knowledge_states","xp_events","missions","profiles"]){seed();state.failTable=table;data=await loadMissionLabV48();assert.equal(data.status,"ready");assert.ok(data.selected?.warnings.length);}
seed();tables.attempts=Array.from({length:501},()=>tables.attempts[0]);assert.equal((await loadMissionLabV48()).status,"error");
seed();tables.mission_runs=Array.from({length:30},(_,i)=>({...tables.mission_runs[0],id:id(i+1000),completed_at:new Date(Date.UTC(2026,0,i+1)).toISOString()}));data=await loadMissionLabV48();assert.equal(data.runs.length,25);assert.equal((await loadMissionLabV48(id(1000))).status,"invalid");
for(const status of ["empty","error","invalid"] as const){const html=renderToStaticMarkup(createElement(RealMissionLabViewV48,{data:{status,runs:[],selected:null,message:"Message sans détail privé"}}));assert.ok(html.includes("Missions réelles"));}
// Existing V4.7 remains synthetic, including numeric XP and the same low-reliability mask.
html=renderToStaticMarkup(createElement(MissionCompletionPreviewV4,{mission:{name:"Scénario",domain:"Sciences",level:2,correct:3,total:3,xp:45,review:"Notion"},masteryScore:453,reliability:.62,lowReliability:false,feedback:{headline:"Belle progression",summary:"Synthétique",nextStep:"À revoir",delta:3,status:"improved"}}));
assert.ok(html.includes("XP gagnés · exemple"));assert.ok(html.includes("453"));assert.ok(html.includes("Évolution estimée : +3"));
console.log("PASS V4.8: owner/admin authorization, fail-closed reads, user isolation, immutable counters/XP, safe projections, bounded list, partial/empty/error/legacy states, current-only estimates, low reliability masking and V4.7 compatibility.");
