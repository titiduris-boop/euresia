import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { SupabaseClient } from "@supabase/supabase-js";
const state = {
  user: { id: "authenticated-server-user" } as { id: string } | null,
  username: null as string | null, onboarding: true, diagnostic: true,
  verificationError: false, exchangeError: false, profileError: false, returnTo: undefined as string | undefined,
  exchanged: [] as string[], profileIds: [] as string[],
};
const client = {
  auth: {
    getUser: async () => ({ data: { user: state.user }, error: state.verificationError ? { code: "invalid-session" } : null }),
    exchangeCodeForSession: async (code: string) => { state.exchanged.push(code); return { error: state.exchangeError ? { code: "bad-code" } : null }; },
    verifyOtp: async () => ({ error: null }),
  },
  from: (table: string) => {
    const chain = { select: () => chain, eq: (_key: string, id: string) => { if (table === "profiles") state.profileIds.push(id); return chain; }, limit: () => chain,
      maybeSingle: async () => ({ data: table === "profiles" ? { username: state.username } : table === "user_onboarding_profiles" ? (state.onboarding ? { completed_at: "now" } : null) : (state.diagnostic ? { id: "done" } : null), error: table === "profiles" && state.profileError ? { code: "unavailable" } : null }) };
    return chain;
  },
} as unknown as SupabaseClient;
(globalThis as Record<string,unknown>).__authRoutes = { state, client };
const root = new URL("../", import.meta.url);
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.invalid";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "offline-placeholder";
registerHooks({ resolve(specifier, context, next) {
  if (specifier === "next/server") return next("next/server.js", context);
  const mocks: Record<string,string> = {
    "server-only": "export {};",
    "@/lib/supabase/server": "export const createClient=async()=>globalThis.__authRoutes.client;",
    "next/headers": "export const cookies=async()=>({get:()=>globalThis.__authRoutes.state.returnTo ? {value:globalThis.__authRoutes.state.returnTo} : undefined});",
    "next/navigation": "export const redirect=path=>{throw new Error('redirect:'+path)};",
    "@supabase/ssr": `export const createServerClient=(_url,_key,options)=>({ ...globalThis.__authRoutes.client, auth: {
      ...globalThis.__authRoutes.client.auth,
      getClaims:async()=>{options.cookies.setAll([{name:'refreshed-session',value:'offline-token',options:{path:'/'}}]);return {data:{claims:globalThis.__authRoutes.state.user}};}
    }});`,
  };
  if (mocks[specifier]) return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
  const url = specifier.startsWith("@/") ? new URL(specifier.slice(2),root) : specifier.startsWith(".") ? new URL(specifier,context.parentURL) : null;
  if (url && !existsSync(fileURLToPath(url)) && existsSync(fileURLToPath(url)+".ts")) return {url:pathToFileURL(fileURLToPath(url)+".ts").href,shortCircuit:true};
  return next(specifier,context);
} });
const { NextRequest } = await import("next/server.js");
const callback = await import("../app/auth/callback/route.ts");
const confirm = await import("../app/auth/confirm/route.ts");
const continuation = await import("../app/auth/continue/route.ts");
const { updateSession } = await import("../lib/supabase/proxy.ts");
const request = (path: string) => new NextRequest("https://current-codespace.app.github.dev"+path);
const location = (response: Response) => new URL(response.headers.get("location")!).pathname;
assert.equal(location(await callback.GET(request("/auth/callback"))),"/auth/error");
state.exchangeError=true;
assert.equal(location(await callback.GET(request("/auth/callback?code=bad"))),"/auth/error");
state.exchangeError=false;
assert.equal(location(await callback.GET(request("/auth/callback?code=good&next=https://evil.com"))),"/auth/username");
assert.equal(state.profileIds.at(-1),state.user?.id);
state.username="ChosenPlayer";
assert.equal(location(await callback.GET(request("/auth/callback?code=good&next=//evil.com"))),"/protected");
assert.equal(location(await callback.GET(request("/auth/callback?code=good&next=/protected/league"))),"/protected/league");
assert.equal(location(await callback.GET(request("/auth/callback?code=good&recovery=1"))),"/auth/update-password");
assert.equal(location(await confirm.GET(request("/auth/confirm?token_hash=test&type=signup&next=javascript:alert(1)"))),"/protected");
state.onboarding=false;
assert.equal(location(await callback.GET(request("/auth/callback?code=good"))),"/onboarding");
state.onboarding=true;state.diagnostic=false;
assert.equal(location(await callback.GET(request("/auth/callback?code=good"))),"/diagnostic");
state.diagnostic=true;state.returnTo="/protected/league";
const completed=await continuation.GET(request("/auth/continue"));
assert.equal(location(completed),"/protected/league");
assert.match(completed.headers.get("set-cookie")!,/cpg-auth-next=;/);
const previousNodeEnv = process.env.NODE_ENV;
try {
  process.env.NODE_ENV = "development";
  state.returnTo = undefined;
  const forwardedHost = "shiny-succotash-example-3000.app.github.dev";
  const internalRequest = (host = forwardedHost) => new NextRequest("http://localhost:3000/auth/continue?next=https://evil.example", {
    headers: { "x-forwarded-host": host, "x-forwarded-proto": "https" },
  });
  for (const destination of ["/onboarding", "/diagnostic", "/protected"]) {
    state.onboarding = destination !== "/onboarding";
    state.diagnostic = destination === "/protected";
    assert.equal((await continuation.GET(internalRequest())).headers.get("location"), `https://${forwardedHost}${destination}`);
  }
  for (const host of ["evil.example", `${forwardedHost}/path`, `${forwardedHost}, evil.example`]) {
    assert.equal((await continuation.GET(internalRequest(host))).headers.get("location"), "http://localhost:3000/protected");
  }
  assert.equal((await continuation.GET(new NextRequest("http://localhost:3000/auth/continue"))).headers.get("location"), "http://localhost:3000/protected");
  process.env.NODE_ENV = "production";
  assert.equal((await continuation.GET(internalRequest())).headers.get("location"), "http://localhost:3000/protected");
} finally {
  if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = previousNodeEnv;
  state.onboarding = true; state.diagnostic = true; state.returnTo = "/protected/league";
}
console.log("PASS real /auth/continue redirects: development Codespaces, safe fallback, production and external next rejection");
state.user=null;
assert.equal(location(await callback.GET(request("/auth/callback?code=good"))),"/auth/error");
assert.equal(location(await continuation.GET(request("/auth/continue"))),"/auth/login");
assert.equal((await updateSession(request("/start"))).status,200);
let response=await updateSession(request("/protected/league"));
assert.equal(location(response),"/auth/login");
assert.match(response.headers.get("set-cookie")!,/refreshed-session/);
assert.equal((await updateSession(request("/api/attempts"))).status,401);
state.user={id:"server-user"};state.username=null;
response=await updateSession(request("/protected/league"));
assert.equal(location(response),"/auth/username");
assert.match(response.headers.get("set-cookie")!,/cpg-auth-next=%2Fprotected%2Fleague/);
response=await updateSession(request("/api/attempts"));
assert.equal(response.status,403);assert.match(response.headers.get("set-cookie")!,/refreshed-session/);
state.profileError=true;assert.equal((await updateSession(request("/protected"))).status,200);
assert.equal((await updateSession(request("/api/attempts"))).status,503);
state.profileError=false;state.username="CompletePlayer";
state.verificationError=true;assert.equal((await updateSession(request("/api/attempts"))).status,401);
state.verificationError=false;
assert.equal((await updateSession(request("/protected/league"))).status,200);
response=await updateSession(request("/onboarding?next=/protected/league"));
assert.match(response.headers.get("set-cookie")!,/cpg-auth-next=%2Fprotected%2Fleague/);
response=await updateSession(request("/diagnostic?next=https://evil.com"));
assert.match(response.headers.get("set-cookie")!,/cpg-auth-next=%2Fprotected;/);
state.username=null;
assert.equal((await updateSession(request("/auth/username"))).status,200);
assert.equal((await updateSession(request("/auth/update-password"))).status,200);
console.log("Step 23 real route/proxy handlers: callback, confirmation, recovery, sanitized next, product states, server ownership, cookie preservation, anonymous and legacy API guards passed");

const savedEnvironment = process.env.NODE_ENV;
try {
  process.env.NODE_ENV = "development";
  const host = "demo-codespace-3000.app.github.dev";
  for (const internal of ["localhost", "127.0.0.1", "0.0.0.0"]) {
    const req = (path: string) => new NextRequest(`http://${internal}:3000${path}`, { headers: { "x-forwarded-host": host, "x-forwarded-proto": "https" } });
    const publicLocation = (response: Response, path: string) => {
      const target = new URL(response.headers.get("location")!);
      assert.equal(target.origin, `https://${host}`); assert.equal(target.pathname, path);
      assert.ok(!["localhost", "127.0.0.1", "0.0.0.0"].includes(target.hostname));
    };
    state.user = { id: "server-user" }; state.username = null; state.returnTo = undefined;
    state.onboarding = true; state.diagnostic = true;
    publicLocation(await continuation.GET(req("/auth/continue")), "/auth/username");
    publicLocation(await updateSession(req("/protected")), "/auth/username");
    state.username = "ChosenPlayer"; state.onboarding = false;
    publicLocation(await continuation.GET(req("/auth/continue")), "/onboarding");
    state.onboarding = true; state.diagnostic = false;
    publicLocation(await continuation.GET(req("/auth/continue")), "/diagnostic");
    state.diagnostic = true;
    publicLocation(await continuation.GET(req("/auth/continue")), "/protected");
    publicLocation(await callback.GET(req("/auth/callback?code=good")), "/protected");
    publicLocation(await callback.GET(req("/auth/callback?code=good&recovery=1")), "/auth/update-password");
    publicLocation(await callback.GET(req("/auth/callback")), "/auth/error");
    publicLocation(await confirm.GET(req("/auth/confirm?token_hash=valid&type=signup")), "/protected");
    publicLocation(await confirm.GET(req("/auth/confirm")), "/auth/error");
    state.user = null;
    publicLocation(await updateSession(req("/protected")), "/auth/login");
  }
} finally {
  if (savedEnvironment === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = savedEnvironment;
}
console.log("PASS 26F-0 real handlers: login/username/onboarding/diagnostic entry, callback/confirm/error/recovery and proxy retain Codespaces origin");
