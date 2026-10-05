// Offline timings of actual handlers/pages with a declared transport latency.
// No network, real player, external writes or production timing claims.
import { performance } from "node:perf_hooks";
import { AsyncLocalStorage } from "node:async_hooks";
import { registerHooks } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { execFileSync } from "node:child_process";
const baseline = process.argv.includes("--baseline");
const sourceCache = new Map<string, string>();
const importStart = performance.now();
function source(url: string) {
  const path = fileURLToPath(url);
  const root = fileURLToPath(new URL("../", import.meta.url));
  if (!baseline || !path.startsWith(root) || !/^(app|lib|components)\//.test(path.slice(root.length))) return readFileSync(path, "utf8");
  if (!sourceCache.has(path)) sourceCache.set(path, execFileSync("git", ["show", `HEAD:${path.slice(root.length)}`], { encoding: "utf8" }));
  return sourceCache.get(path)!;
}
import { admin, fixture, tables, state, request } from "./test-support/session-memory.mts";
const dbMs = Number(process.env.MISSION_MEASURE_DB_MS ?? 80);
const authMs = Number(process.env.MISSION_MEASURE_AUTH_MS ?? 40);
const events: {kind:string; name:string; start:number; end:number}[] = [];
const wait = (ms:number) => new Promise(resolve => setTimeout(resolve, ms));
const from = admin.from.bind(admin);
admin.from = (table:string) => {
  const query = from(table); const then = query.then.bind(query);
  query.then = (resolve) => {
    const start = performance.now();
    return wait(dbMs).then(() => then(result => {events.push({kind:"db", name:table, start, end:performance.now()}); return resolve(result);}));
  }; return query;
};
const rpc = admin.rpc.bind(admin);
admin.rpc = (name, params) => {
  if(name !== "get_player_knowledge_facts_v1") return rpc(name, params);
  return (async () => {
    const start=performance.now(); await wait(dbMs); events.push({kind:"rpc",name,start,end:performance.now()});
    return {error:null,data:{user_id:state.user?.id,as_of:new Date().toISOString(),nodes:[{
      knowledge_node_id:"node-1",slug:"node-1",title:"Fixture",domain:{slug:"history",name:"Histoire",sort_order:1,is_active:true},
      theme:{slug:"theme",name:"Thème",sort_order:1},chapter:{slug:"chapter",name:"Chapitre",sort_order:1},current_state:"learning",
      next_review_at:null,last_seen_at:null,canonical_approved:true,available:true,mission_id:"mission-1",active_session_id:null,
    }]}};
  })() as ReturnType<typeof admin.rpc>;
};
const scopes = new AsyncLocalStorage<Map<unknown, unknown>>();
const cache = (fn:(...args:unknown[])=>unknown) => (...args:unknown[]) => {
  const scope = scopes.getStore(); if (!scope) return fn(...args);
  if (!scope.has(fn)) scope.set(fn,new Map());
  const calls = scope.get(fn) as Map<string,unknown>; const key=JSON.stringify(args);
  if (!calls.has(key)) calls.set(key,fn(...args)); return calls.get(key);
};
Object.assign(globalThis,{__missionMeasure:{admin,cache,auth:async()=>{
  const start=performance.now(); await wait(authMs); events.push({kind:"auth",name:"getUser",start,end:performance.now()});return {data:{user:state.user},error:null};
}}});
registerHooks({resolve(specifier,context,next){
  const mocks:Record<string,string>={
    react:`import React from ${JSON.stringify(new URL('../node_modules/react/index.js',import.meta.url).href)};export * from ${JSON.stringify(new URL('../node_modules/react/index.js',import.meta.url).href)};export const cache=globalThis.__missionMeasure.cache;export default React;`,
    "@/lib/supabase/server":"export const createClient=async()=>({from:globalThis.__missionMeasure.admin.from,auth:{getUser:globalThis.__missionMeasure.auth}});",
    "next/headers":"export const cookies=async()=>({get:()=>undefined});",
    "next/navigation":"export const redirect=p=>{throw new Error('redirect:'+p)};export const notFound=()=>{throw new Error('notFound')};",
    // Secondary sidebar has its own streaming/failure tests; measure Mission critical content only.
    "@/components/product-navigation-v1": "export const ProductNavigationV1=()=>null;export const ProductNavigationLinksV1=()=>null;",
    "@/components/navigation/sidebar-player-summary-v1": "export const SidebarPlayerSummaryV1=()=>null;export const SidebarPlayerSummarySkeletonV1=()=>null;",
    "@/components/mission-runner":"export const MissionRunner=props=>{globalThis.__missionMeasure.renderedMission=props;return null;};",
    "@/components/express-session-continue":"export const ExpressSessionContinue=()=>null;",
    "next/link":"export default function Link(){return null;}",
  };
  if(specifier === "react" && context.parentURL?.includes("node_modules")) return next(specifier,context);
  if(mocks[specifier])return {url:'data:text/javascript,'+encodeURIComponent(mocks[specifier]),shortCircuit:true};
  if(specifier.startsWith('@/')&&specifier.includes('components/'))return {url:new URL('../'+specifier.slice(2)+'.tsx',import.meta.url).href,shortCircuit:true};
  return next(specifier,context);
},load(url,context,next){if(url.endsWith('.tsx') || (baseline && url.startsWith(new URL('../',import.meta.url).href) && /\/lib\/.*\.ts$/.test(url)) || (baseline && url.includes('/app/') && url.endsWith('.ts')))return {format:'module',source:ts.transpileModule(source(url),{compilerOptions:{target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.ESNext}}).outputText,shortCircuit:true};return next(url,context);}});
const {POST:express}=await import('../app/api/sessions/express-v1/route.ts');
const {POST:advance}=await import('../app/api/sessions/express-v1/next/route.ts');
const {POST:start}=await import('../app/api/mission-runs/start/route.ts');
const {default:MissionPage}=await import('../app/missions/[missionId]/page.tsx');
const {default:ContinuePage}=await import('../app/express/continue/page.tsx');
const {default:TrainingPage}=await import('../app/protected/knowledge/train/[...nodePath]/page.tsx');
const {default:Layout}=await import('../app/missions/layout.tsx');
async function renderServer(element:unknown):Promise<void>{
 if(!element||typeof element!=='object')return;
 const e=element as {type:unknown;props:{children?:unknown}};
 if(typeof e.type==='function'){await renderServer(await e.type(e.props));return;}
 for(const child of Array.isArray(e.props?.children)?e.props.children:[e.props?.children])await renderServer(child);
}
async function measured(name:string,fn:()=>Promise<unknown>){const offset=events.length;const begin=performance.now();const result=await fn();return {result,timing:{name,ms:Math.round(performance.now()-begin),auth:events.slice(offset).filter(e=>e.kind==='auth').length,db:events.slice(offset).filter(e=>e.kind==='db'||e.kind==='rpc').length,queries:events.slice(offset).map(e=>({kind:e.kind,name:e.name,start:Math.round(e.start-begin),end:Math.round(e.end-begin)}))}};}
const moduleLoadMs = Math.round(performance.now() - importStart);
const directLaunch = source(new URL("../components/express-session-launcher.tsx", import.meta.url).href).includes("const nextResponse");
const report=[];
for(const path of ['home-new','home-session-resume','home-run-resume','knowledge-new','knowledge-resume',...(process.argv.includes('--historical')?['knowledge-historical-resume']:[])]){
 fixture();tables.profiles[0].username='MeasurePlayer';tables.user_onboarding_profiles=[{user_id:'player',completed_at:'2026-10-01'}];tables.diagnostic_runs=[{user_id:'player',id:'diagnostic',status:'completed'}];
 for(const row of tables.interactions)Object.assign(row,{interaction_type:'qcm',prompt:'Fixture',public_payload:{options:[{id:'a',label:'A'},{id:'b',label:'B'}]},base_difficulty:1});
 for(const row of tables.mission_steps)row.public_payload={};
 const stages=[];let sessionId:string|undefined;let missionId='mission-1';
 if(path.startsWith('home')){
  if(path.endsWith('resume')) { const existing=await (await express()).json(); if(path==='home-run-resume')await advance(request({sessionId:existing.sessionId})); }
  const creation=await measured('express create/resume',async()=>{const response=await express();if(!response.ok)throw new Error(await response.text());return response.json();});stages.push(creation.timing);sessionId=creation.result.sessionId;
  if (!directLaunch) { const cont=await measured('continue SSR + prerequisites',()=>scopes.run(new Map(),()=>renderServer( Layout({children:ContinuePage({searchParams:Promise.resolve({sessionId})})}))));stages.push(cont.timing); }
  const next=await measured('express next: resolve + create/resume run',async()=>{const response=await advance(request({sessionId}));if(!response.ok)throw new Error(await response.text());return response.json();});stages.push(next.timing);missionId=next.result.mission.id;
 }else {
  if(path.endsWith('resume'))await start(request({missionId,timezone:'UTC'}));
  if(path==='knowledge-historical-resume') {
    const progressed=tables.mission_runs[0];progressed.started_at='2026-10-04T21:39:27.330928Z';
    tables.mission_runs.push({...progressed,id:'historical-empty',started_at:'2026-10-04T21:39:27.350714Z'});
    tables.attempts=tables.mission_steps.filter(s=>s.mission_id===missionId&&s.role!=='discovery').map((s,i)=>({id:`historical-answer-${i}`,user_id:'player',mission_run_id:progressed.id,mission_step_id:s.id,interaction_id:s.interaction_id,is_correct:true,created_at:progressed.started_at}));
  }
  const training=await measured('training: prerequisites + knowledge RPC + redirect',()=>scopes.run(new Map(),async()=>{
    try{await renderServer(TrainingPage({params:Promise.resolve({nodePath:['history','theme','chapter','node-1']})}));}catch(error){if(!(error instanceof Error)||error.message!=='redirect:/missions/mission-1')throw error;}
  })); stages.push(training.timing);
 }
 const page=await measured('mission SSR: prerequisites + content + resume',()=>scopes.run(new Map(),()=>renderServer(Layout({children:MissionPage({params:Promise.resolve({missionId}),searchParams:Promise.resolve({sessionId})})}))));stages.push(page.timing);
 const run=await measured('mission start: timezone + validation + create/resume',async()=>{const response=await start(request({missionId,timezone:'UTC'}));if(!response.ok)throw new Error(await response.text());return response.json();});stages.push(run.timing);
 report.push({path,ms:stages.reduce((sum,s)=>sum+s.ms,0),auth:stages.reduce((sum,s)=>sum+s.auth,0),db:stages.reduce((sum,s)=>sum+s.db,0),stages, observed:{mission:(globalThis as unknown as {__missionMeasure:{renderedMission:unknown}}).__missionMeasure.renderedMission,run:run.result,sessions:structuredClone(tables.learning_sessions),slots:structuredClone(tables.session_slots),runs:structuredClone(tables.mission_runs)}});
}
const output={baseline,moduleLoadMs,transport:{dbMs,authMs,mode:'offline injected latency; actual handlers and server content; no network/hydration'},report};
const outputPath = process.argv.slice(2).find(argument => !argument.startsWith("--")) ?? "/tmp/mission-measure.json";
writeFileSync(outputPath,JSON.stringify(output,null,2));
console.log(JSON.stringify(output.report.map(({path,ms,auth,db,stages})=>({path,ms,auth,db,stages:stages.map(({name,ms,auth,db})=>({name,ms,auth,db}))})),null,2));
