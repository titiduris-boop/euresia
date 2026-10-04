// Run with --conditions=react-server: real React request cache, isolated transport.
import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import React from "react";

type Scope = { user: string | null; username: string | null; onboarding: boolean; diagnostic: boolean; fail: string; calls: string[]; cache: Map<unknown, unknown> };
const scopes = new AsyncLocalStorage<Scope>();
Object.assign(globalThis, { __missionEntryScopes: scopes });
registerHooks({ resolve(specifier, context, next) {
  const mocks: Record<string, string> = {
    "server-only": "export {};",
    "next/headers": "export const cookies=async()=>({get:()=>undefined});",
    "next/navigation": "export const redirect=path=>{throw new Error('redirect:'+path)};",
    "@/lib/supabase/admin": "export const createAdminClient=()=>{throw new Error('No privileged player writes permitted')};",
    "@/lib/supabase/server": `export const createClient=async()=>({
      auth:{getUser:async()=>{const s=globalThis.__missionEntryScopes.getStore();s.calls.push('auth');await new Promise(r=>setImmediate(r));return {data:{user:s.user?{id:s.user}:null},error:null}}},
      from:table=>{let owner;const q={select:()=>q,eq:(key,value)=>{if(key==='user_id'||key==='id')owner=value;return q;},limit:()=>q,
      maybeSingle:async()=>{const s=globalThis.__missionEntryScopes.getStore();s.calls.push(table);if(owner!==s.user)throw new Error('Ownership missing');
        await new Promise(r=>setImmediate(r));return {error:s.fail===table?new Error('read failed'):null,data:table==='profiles'?{username:s.username}:table==='user_onboarding_profiles'?(s.onboarding?{completed_at:'2026-10-01'}:null):(s.diagnostic?{id:'diagnostic'}:null)};}};return q;}
    });`,
  };
  if (mocks[specifier]) return { url: "data:text/javascript," + encodeURIComponent(mocks[specifier]), shortCircuit: true };
  if (specifier.startsWith("@/")) {
    const url = new URL("../" + specifier.slice(2) + ".ts", import.meta.url);
    if (existsSync(fileURLToPath(url))) return { url: url.href, shortCircuit: true };
  }
  if (specifier.startsWith(".")) {
    const url = new URL(specifier + ".ts", context.parentURL);
    if (existsSync(fileURLToPath(url))) return { url: url.href, shortCircuit: true };
  }
  return next(specifier, context);
} });
const internals = (React as unknown as { __SERVER_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE: { A: null | { getCacheForType: (factory: () => unknown) => unknown } } }).__SERVER_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
assert.ok(internals, "React server condition required");
const previous = internals.A;
internals.A = { getCacheForType(factory) { const scope = scopes.getStore()!; if (!scope.cache.has(factory)) scope.cache.set(factory, factory()); return scope.cache.get(factory); } };
const { getPlayerEntryV1, requireEntryStageV1 } = await import("../lib/auth/player-entry-v1.ts");
const { getCurrentPublicIdentityV1 } = await import("../lib/auth/public-identity-v1.ts");
async function request(user: string | null, options: Partial<Scope> = {}) {
  const scope: Scope = { user, username: user, onboarding: true, diagnostic: true, fail: "", calls: [], cache: new Map(), ...options };
  return scopes.run(scope, async () => {
    const [home, knowledge, identity] = await Promise.all([getPlayerEntryV1("/protected"), getPlayerEntryV1("/protected/knowledge"), getCurrentPublicIdentityV1()]);
    assert.equal(home.identity?.userId ?? null, user);
    assert.equal(knowledge.identity, home.identity);
    assert.equal(identity, home.identity);
    assert.equal(scope.calls.filter(c => c === "auth").length, 1);
    assert.equal(scope.calls.filter(c => c === "profiles").length, user ? 1 : 0);
    if (user && scope.username) {
      for (const table of ["user_onboarding_profiles", "diagnostic_runs"]) assert.equal(scope.calls.filter(c => c === table).length, 1);
      if (scope.onboarding && scope.diagnostic) {
        assert.equal(home.destination, "/protected"); assert.equal(knowledge.destination, "/protected/knowledge");
        await requireEntryStageV1("complete"); assert.equal(scope.calls.length, 4, "Layout/page/menu do not reread player facts");
      }
    }
    return home;
  });
}
try {
  const [a, b] = await Promise.all([request("player-a"), request("player-b")]);
  assert.notEqual(a.identity, b.identity);
  assert.notEqual(a.identity, (await request("player-a")).identity, "Fresh request revalidates");
  assert.match((await request(null)).destination, /^\/auth\/login/);
  assert.match((await request("player", { username: null })).destination, /^\/auth\/username/);
  assert.match((await request("player", { onboarding: false, fail: "diagnostic_runs" })).destination, /^\/onboarding/, "Onboarding redirect still takes priority over a later Diagnostic read error");
  assert.match((await request("player", { diagnostic: false })).destination, /^\/diagnostic/);
  await assert.rejects(request("player", { fail: "profiles" }), /Impossible de lire le profil/);
  await assert.rejects(request("player", { fail: "user_onboarding_profiles" }), /Unable to load onboarding state/);
  await assert.rejects(request("player", { fail: "diagnostic_runs" }), /Unable to load Diagnostic state/);
} finally { internals.A = previous; }
console.log("PASS Mission entry cache: one validated auth/profile/prerequisite read per request; concurrent player isolation, fresh requests, redirects and error priority preserved");
