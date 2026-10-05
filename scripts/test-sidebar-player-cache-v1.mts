// Run with node --conditions=react-server scripts/test-sidebar-player-cache-v1.mts
import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { registerHooks } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import React from "react";
import ts from "typescript";

type Scope = { user: string; calls: string[]; cache: Map<unknown, unknown>; leagueGate?: Promise<void> };
const scopes = new AsyncLocalStorage<Scope>();
(globalThis as Record<string, unknown>).__sidebarScopes = scopes;
registerHooks({
  resolve(specifier, context, next) {
    const mocks: Record<string, string> = {
      "server-only": "export {};",
      "next/headers": "export const cookies = async () => ({get:()=>undefined});",
      "next/navigation": "export const redirect = path => {throw new Error('redirect:'+path)};",
      "@/lib/supabase/server": `export const createClient = async () => ({
        auth: {getUser: async () => {const s=globalThis.__sidebarScopes.getStore();s.calls.push('auth');return {data:{user:{id:s.user}},error:null}}},
        from: table => {const s=globalThis.__sidebarScopes.getStore();const chain={select:()=>chain,eq:()=>chain,limit:()=>chain,
          in:()=>chain,order:()=>chain,maybeSingle:async()=>{s.calls.push(table);return {data:table==='profiles'?{username:s.user}:table==='user_onboarding_profiles'?{completed_at:'2026-10-01'}:table==='diagnostic_runs'?{id:'done'}:null,error:null}}};return chain}
      });`,
      "@/lib/supabase/admin": `export const createAdminClient = () => ({rpc:async(name,args)=>{
        const s=globalThis.__sidebarScopes.getStore();s.calls.push(name);
        if(args.p_user_id!==s.user)throw new Error('RPC ownership mismatch');
        if(name==='get_player_knowledge_facts_v1')return {data:{user_id:s.user,as_of:'2026-10-01T12:00:00Z',nodes:[]},error:null};
        if(name==='get_weekly_league_v1') {if(s.leagueGate)await s.leagueGate;return {data:{startsAt:'2026-09-28',endsAt:'2026-10-05',tierLevel:1,participants:1,standings:[{userId:s.user,rank:4,displayName:s.user,isCurrentUser:true,leaguePoints:0,zone:'maintien'}]},error:null}}
        return {data:{user_id:s.user,as_of:'2026-10-01T12:00:00Z',global_rating:null,domains:[],domain_ratings:[],histories:[],total_xp:0,streak:null,knowledge_summaries:[]},error:null};
      }});`,
    };
    if(mocks[specifier])return {url:'data:text/javascript,'+encodeURIComponent(mocks[specifier]),shortCircuit:true};
    const url=specifier.startsWith('@/')?new URL('../'+specifier.slice(2),import.meta.url):specifier.startsWith('.')?new URL(specifier,context.parentURL):null;
    if(url && !existsSync(fileURLToPath(url)))for(const ext of ['.ts','.tsx'])if(existsSync(fileURLToPath(url)+ext))return {url:url.href+ext,shortCircuit:true};
    return next(specifier,context);
  },
  load(url,context,next) {
    if(url.endsWith('.tsx'))return {format:'module',source:ts.transpileModule(readFileSync(fileURLToPath(url),'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ESNext}}).outputText,shortCircuit:true};
    return next(url,context);
  },
});
const internals=(React as unknown as {__SERVER_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE:{A:null|{getOwner:()=>null;getCacheForType:(factory:()=>unknown)=>unknown}}}).__SERVER_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
assert.ok(internals,'React server condition required');
const previous=internals.A;
internals.A={getOwner:()=>null,getCacheForType(factory){const s=scopes.getStore()!;if(!s.cache.has(factory))s.cache.set(factory,factory());return s.cache.get(factory)}};
const {requirePlayerEntryV1}=await import('../lib/progression/require-player-entry-v1.ts');
const {getPlayerProgressionV1}=await import('../lib/progression/player-progression-v1.ts');
const {getPlayerKnowledgeV1}=await import('../lib/progression/player-knowledge-v1.ts');
const {getWeeklyLeagueV1}=await import('../lib/gamification/weekly-league-v1.ts');
const {getCurrentPublicIdentityV1}=await import('../lib/auth/public-identity-v1.ts');
const {hasActiveExpressSessionV1}=await import('../lib/learning/express-entry-v1.ts');
const {SidebarPlayerSummaryV1}=await import('../components/navigation/sidebar-player-summary-v1.tsx');
async function request(route:'home'|'league',withSidebar:boolean,user='PlayerA') {
  const s:Scope={user,calls:[],cache:new Map()};
  return scopes.run(s,async()=>{
    const sidebar=withSidebar?SidebarPlayerSummaryV1():null;
    await requirePlayerEntryV1();
    if(route==='home') {
      await Promise.all([getPlayerProgressionV1(),hasActiveExpressSessionV1()]);
      const knowledge=getPlayerKnowledgeV1('2026-10-01T12:00:00Z');
      assert.equal(knowledge,getPlayerKnowledgeV1('2026-10-01T12:00:00Z'),'Knowledge shares only the same request/asOf promise');
      await knowledge;
    } else await getWeeklyLeagueV1();
    const summary=await sidebar;
    assert.equal(s.calls.filter(c=>c==='auth').length,1);
    assert.equal(s.calls.filter(c=>c==='profiles').length,1);
    if(withSidebar){assert.equal(s.calls.filter(c=>c==='get_player_progression_facts_v1').length,1);assert.equal(s.calls.filter(c=>c==='get_weekly_league_v1').length,1);assert.equal(summary!.props.username,user)}
    return {auth:1,db:s.calls.length-1};
  });
}
try {
  const homeBefore=await request('home',false),homeAfter=await request('home',true);
  const leagueBefore=await request('league',false),leagueAfter=await request('league',true);
  assert.deepEqual([homeBefore,homeAfter,leagueBefore,leagueAfter],[{auth:1,db:6},{auth:1,db:7},{auth:1,db:4},{auth:1,db:5}]);
  console.log('Transport mock counts (React render only):',JSON.stringify({homeBefore,homeAfter,leagueBefore,leagueAfter}));
  await Promise.all([request('home',true,'PlayerA'),request('league',true,'PlayerB')]);
  await request('home',true,'PlayerA'); // Fresh request must load every reader again.
  let release!:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve});
  await scopes.run({user:'SlowLeague',calls:[],cache:new Map(),leagueGate:gate},async()=>{
    let summaryDone=false;
    const sidebar=SidebarPlayerSummaryV1().then(()=>{summaryDone=true});
    await requirePlayerEntryV1();await getPlayerProgressionV1();
    assert.equal(summaryDone,false,'Home progression completes while sidebar league remains pending');
    assert.equal(getWeeklyLeagueV1(),getWeeklyLeagueV1(),'Shared in-flight league promise');
    const identity=await getCurrentPublicIdentityV1();assert.equal(identity!.username,'SlowLeague');
    release();await sidebar;
  });
} finally {internals.A=previous}
console.log('PASS sidebar real React cache: no duplicate identity/progression/league, concurrent user isolation, fresh requests, slow league independent of Home');
