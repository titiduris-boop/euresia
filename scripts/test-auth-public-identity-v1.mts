import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync, globSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { state } from "./player-progression-test-runtime.mts";
const { validateUsername, normalizeUsername, RESERVED_USERNAMES_V1, validatePassword, authErrorMessage } = await import("../lib/auth/identity-rules-v1.ts");
const { destinationForEntryV1, safeInternalDestination, authCallbackUrl } = await import("../lib/auth/routing-v1.ts");
const { publicRequestOriginV1 } = await import("../lib/auth/public-request-origin-v1.ts");
const codespacesHost = "shiny-succotash-example-3000.app.github.dev";
const originRequest = (host?: string, protocol?: string, url = "http://localhost:3000/auth/continue") => new Request(url, {
  headers: { ...(host === undefined ? {} : { "x-forwarded-host": host }), ...(protocol === undefined ? {} : { "x-forwarded-proto": protocol }) },
});
assert.equal(publicRequestOriginV1(originRequest(), true), "http://localhost:3000");
assert.equal(publicRequestOriginV1(originRequest(codespacesHost, "https"), true), `https://${codespacesHost}`);
assert.equal(publicRequestOriginV1(originRequest(codespacesHost, "https"), false), "http://localhost:3000");
assert.equal(publicRequestOriginV1(originRequest(codespacesHost, "https", "https://culture.example/auth/continue"), true), "https://culture.example");
assert.equal(publicRequestOriginV1(new Request("http://localhost:3000", { headers: { host: codespacesHost } }), true), "http://localhost:3000");
for (const host of ["evil.example", `${codespacesHost}.evil.example`, `evil@${codespacesHost}`, `${codespacesHost}/path`, `${codespacesHost}\\path`, `${codespacesHost}:443`, `${codespacesHost}?x=1`, `${codespacesHost}#x`, `${codespacesHost}, evil.example`, `https://${codespacesHost}`, "nested.name.app.github.dev", "-bad.app.github.dev", "bad-.app.github.dev", "bad_name.app.github.dev", `${"a".repeat(64)}.app.github.dev`, "app.github.dev", `${codespacesHost}.`, `%65${codespacesHost}`]) {
  assert.equal(publicRequestOriginV1(originRequest(host, "https"), true), "http://localhost:3000", host);
}
for (const protocol of [undefined, "http", "https,http", "https, https", "HTTPS"]) {
  assert.equal(publicRequestOriginV1(originRequest(codespacesHost, protocol), true), "http://localhost:3000");
}
for (const destination of ["/diagnostic", "/protected"]) {
  assert.equal(new URL(destination, publicRequestOriginV1(originRequest(codespacesHost, "https"), true)).href, `https://${codespacesHost}${destination}`);
}
console.log("PASS public redirect origin: localhost, development Codespaces HTTPS, production and untrusted header rejection");
const { submitAuthV1, startGoogleV1 } = await import("../lib/auth/auth-operations-v1.ts");
const { verifyAuthCallbackV1 } = await import("../lib/auth/callback-v1.ts");
for (const name of ["abc", "Titouan", "mathis42", "clara_75", "CultureKing", "a".repeat(20), "  Player_1  "]) assert.equal(validateUsername(name), null);
for (const name of ["ab", "a".repeat(21), "mon pseudo", "test@email.com", "pseudo!", "école", "", "a\nxx"]) assert.equal(validateUsername(name), "invalid");
assert.equal(normalizeUsername(" \tTitouan\r\n"), "Titouan");
for (const name of RESERVED_USERNAMES_V1) assert.equal(validateUsername(name.toUpperCase()), "reserved");
assert.ok(validatePassword("1234567", "1234567")); assert.ok(validatePassword("abcdefgh", "abcdefgi")); assert.equal(validatePassword("abcdefgh", "abcdefgh"), null);
for (const next of ["https://evil.com", "//evil.com", "javascript:alert(1)", "/\\evil.com", "/%2f%2fevil.com", "/protected/../auth/login", "/auth/login", "/protected?email=private"]) assert.equal(safeInternalDestination(next), "/protected");
assert.equal(safeInternalDestination("/protected/league"), "/protected/league");
const base = { authenticated: true, username: "Titouan", onboarding: true, diagnostic: true };
assert.equal(destinationForEntryV1({ ...base, authenticated: false }), "/auth/login");
assert.equal(destinationForEntryV1({ ...base, username: null }), "/auth/username");
assert.equal(destinationForEntryV1({ ...base, onboarding: false }), "/onboarding");
assert.equal(destinationForEntryV1({ ...base, diagnostic: false }), "/diagnostic");
assert.equal(destinationForEntryV1(base), "/protected");
assert.equal(destinationForEntryV1(base, "/protected/league"), "/protected/league");
assert.equal(destinationForEntryV1({ ...base, username: null }, "/protected/league"), "/auth/username?next=%2Fprotected%2Fleague");
const { getPlayerEntryV1 } = await import("../lib/auth/player-entry-v1.ts");
const { requirePlayerEntryV1 } = await import("../lib/progression/require-player-entry-v1.ts");
state.username = null;
assert.equal((await getPlayerEntryV1()).destination, "/auth/username");
await assert.rejects(requirePlayerEntryV1(), /redirect:\/auth\/username/);
state.username = "Player_21";
assert.equal((await getPlayerEntryV1("/protected/league")).destination, "/protected/league");
await requirePlayerEntryV1();
const calls: { name: string; payload?: unknown }[] = [];
let error: { code: string } | null = null, session: object | null = {}, user: object | null = { id: "internal" };
const auth = Object.fromEntries(["signUp", "signInWithPassword", "resetPasswordForEmail", "updateUser", "signInWithOAuth", "exchangeCodeForSession", "verifyOtp", "getUser"].map(name => [name, async (payload: unknown, options: unknown) => {
  calls.push({ name, payload: name === "resetPasswordForEmail" ? { email: payload, options } : payload }); return { data: { session, user }, error };
}])) as unknown as Parameters<typeof submitAuthV1>[0];
const input = { email: "test@example.com", password: "abcdefgh", confirmation: "abcdefgh", origin: "https://dynamic-codespace.app.github.dev", next: "/protected/league" };
for (const bad of [{ password: "short", confirmation: "short" }, { confirmation: "mismatch" }, { email: "invalid" }]) {
  const before = calls.length; assert.ok((await submitAuthV1(auth, "signup", { ...input, ...bad })).error); assert.equal(calls.length, before);
}
assert.equal((await submitAuthV1(auth, "signup", input)).destination, "/auth/continue");
assert.deepEqual(calls.at(-1)?.payload, { email: input.email, password: input.password, options: { emailRedirectTo: authCallbackUrl(input.origin, input.next) } });
session = null; assert.equal((await submitAuthV1(auth, "signup", input)).destination, "/auth/sign-up-success");
assert.equal((await submitAuthV1(auth, "login", input)).destination, "/auth/continue");
error = { code: "invalid_credentials" }; assert.equal((await submitAuthV1(auth, "login", input)).error, "Email ou mot de passe incorrect.");
assert.doesNotMatch(authErrorMessage({ code: "raw-server-error" }), /raw-server-error/);
for (const mode of ["signup", "forgot", "update"] as const) assert.ok((await submitAuthV1(auth, mode, input)).error);
assert.ok(await startGoogleV1(auth, input.origin));
error = null;
assert.equal((await submitAuthV1(auth, "forgot", input)).sent, true);
assert.deepEqual(calls.at(-1)?.payload, { email: input.email, options: { redirectTo: authCallbackUrl(input.origin, null, true) } });
assert.equal((await submitAuthV1(auth, "update", input)).destination, "/auth/continue");
assert.deepEqual(calls.at(-1)?.payload, { password: input.password });
assert.equal(await startGoogleV1(auth, input.origin, "https://evil.com"), null);
assert.deepEqual(calls.at(-1)?.payload, { provider: "google", options: { redirectTo: authCallbackUrl(input.origin) } });
assert.equal(await verifyAuthCallbackV1(auth, new URLSearchParams()), "error");
error = { code: "expired" }; assert.equal(await verifyAuthCallbackV1(auth, new URLSearchParams("code=x")), "error");
error = null; assert.equal(await verifyAuthCallbackV1(auth, new URLSearchParams("code=x&next=https://evil.com")), "product");
assert.equal(await verifyAuthCallbackV1(auth, new URLSearchParams("code=x&recovery=1")), "recovery");
user = null; assert.equal(await verifyAuthCallbackV1(auth, new URLSearchParams("code=x")), "error");
user = {}; assert.equal(await verifyAuthCallbackV1(auth, new URLSearchParams("token_hash=x&type=recovery"), true), "recovery");
assert.equal(await verifyAuthCallbackV1(auth, new URLSearchParams("token_hash=x&type=invalid"), true), "error");
const { claimCurrentUsernameV1 } = await import("../lib/auth/public-identity-v1.ts");
state.calls.length = 0;
assert.equal(await claimCurrentUsernameV1("  ChosenPlayer  "), "claimed");
assert.equal(state.calls.at(-1)?.name, "claim_username_v1"); assert.equal(state.calls.at(-1)?.p_user_id, "player");
const callsBeforeInvalid = state.calls.length;
assert.equal(await claimCurrentUsernameV1("admin"), "reserved"); assert.equal(state.calls.length, callsBeforeInvalid);
state.user = null; assert.equal(await claimCurrentUsernameV1("ValidPlayer"), "unauthenticated"); assert.equal(state.calls.length, callsBeforeInvalid); state.user = { id: "player" };
const server = readFileSync("lib/auth/public-identity-v1.ts", "utf8");
assert.match(server, /p_user_id: identity.userId/); assert.doesNotMatch(server, /email|user_metadata/);
const sql = readFileSync("supabase/migrations/20261001160000_auth_public_identity_v1.sql", "utf8");
for (const name of RESERVED_USERNAMES_V1) assert.match(sql, new RegExp(`'${name}'`));
assert.match(sql, /grant execute on function public.claim_username_v1\(uuid,text\) to service_role/);
const { WeeklyLeagueOverview } = await import("../components/league/weekly-league-overview.tsx");
const { presentWeeklyLeagueV1 } = await import("../lib/gamification/weekly-league-v1.ts");
const leagueFacts = { startsAt: "2026-09-28T00:00Z", endsAt: "2026-10-05T00:00Z", tierLevel: 1, participants: 2,
 standings: [{ userId: "12345678-1234-4123-8123-123456789012", rank: 1, leaguePoints: 25, displayName: "CurrentPlayer", isCurrentUser: true, zone: "maintien" as const },
 { userId: "12345678-1234-4123-8123-123456789013", rank: 2, leaguePoints: 10, displayName: "CultureKing", isCurrentUser: false, zone: "maintien" as const }] };
const leagueHtml = renderToStaticMarkup(React.createElement(WeeklyLeagueOverview, { league: presentWeeklyLeagueV1(leagueFacts) }));
assert.match(leagueHtml, /CultureKing/); assert.match(leagueHtml, /Toi/); assert.match(leagueHtml, /CurrentPlayer/); assert.doesNotMatch(leagueHtml, /email|12345678-1234/);
const { AuthFormV1 } = await import("../components/auth-form-v1.tsx");
// Mock the server action at module resolution for a static, offline username preview.
const { registerHooks } = await import("node:module");
registerHooks({ resolve(specifier, context, next) {
  if (specifier === "@/app/auth/username/actions") return { url: "data:text/javascript,export const claimUsernameAction=async()=>({error:''});", shortCircuit: true };
  return next(specifier, context);
} });
const { UsernameFormV1 } = await import("../components/username-form-v1.tsx");
const pages: Record<string, string> = {};
const previousGoogleAuthEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED;
try {
delete process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED;
for (const mode of ["login", "signup", "forgot", "update"] as const) {
 const html = renderToStaticMarkup(React.createElement(AuthFormV1, { mode })); pages["/" + mode] = html;
 assert.match(html, /<label/); assert.match(html, /min-h-11/); assert.match(html, /aria-live="polite"/);
 assert.doesNotMatch(html, /Google/);
 if (mode === "login") assert.match(html, /autoComplete="current-password"/i);
 if (mode === "signup" || mode === "update") assert.match(html, /autoComplete="new-password"/i);
 if (mode !== "update") assert.match(html, /autoComplete="email"/i);
}
for (const value of ["false", "TRUE", "1", ""]) {
 process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED = value;
 for (const mode of ["login", "signup", "forgot", "update"] as const) {
  const html = renderToStaticMarkup(React.createElement(AuthFormV1, { mode }));
  assert.doesNotMatch(html, /Google/);
 }
}
process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED = "true";
for (const mode of ["login", "signup", "forgot", "update"] as const) {
 const html = renderToStaticMarkup(React.createElement(AuthFormV1, { mode }));
 if (mode === "login" || mode === "signup") assert.match(html, /Continuer avec Google/);
 else assert.doesNotMatch(html, /Google/);
}
} finally {
 if (previousGoogleAuthEnabled === undefined) delete process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED;
 else process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED = previousGoogleAuthEnabled;
}
pages["/username"] = renderToStaticMarkup(React.createElement(UsernameFormV1));
assert.match(pages["/username"], /autoComplete="username"/i);
assert.doesNotMatch(Object.values(pages).join(""), /test@example|internal|user_metadata/);
console.log("Step 23 local: username, routing, guards, auth doubles, OAuth/callback, UI and privacy passed");
if (process.argv.includes("--write-preview")) {
 const styles = globSync(".next/static/**/*.css").map(file => readFileSync(file, "utf8")).join("\n").replace(/url\(([^)]+)\)/g, (match, raw: string) => {
  const name = raw.replace(/["']/g, "").split("/").at(-1)!;
  const files = globSync(`.next/static/**/${name}`); return files.length ? `url(data:font/woff2;base64,${readFileSync(files[0]).toString("base64")})` : match;
 });
 assert.ok(styles.length); mkdirSync("/tmp/cpg-step23-preview", { recursive: true });
 const routes: Record<string,string> = {};
 for (const [path, html] of Object.entries(pages)) {
  const file = `/tmp/cpg-step23-preview${path}.html`;
  writeFileSync(file, `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${styles}</style></head><body style="font-family:'Plus Jakarta Sans',sans-serif"><main class="flex min-h-svh items-center justify-center px-5 py-8"><div class="w-full max-w-sm">${html}</div></main></body></html>`); routes[path] = file;
 }
 writeFileSync("/tmp/cpg-step23-preview/routes.json", JSON.stringify(routes));
}

for (const internal of ["localhost", "127.0.0.1", "0.0.0.0"]) {
  const url = `http://${internal}:3000/auth/continue`;
  assert.equal(publicRequestOriginV1(originRequest(codespacesHost, "https", url), true), `https://${codespacesHost}`);
  assert.equal(publicRequestOriginV1(originRequest(codespacesHost, "https", url), false), `http://${internal}:3000`);
  for (const host of ["evil.example", `${codespacesHost}:443`, `user@${codespacesHost}`, `${codespacesHost}/path`, `${codespacesHost},proxy`, `two.labels.app.github.dev`, "-bad.app.github.dev"]) {
    assert.equal(publicRequestOriginV1(originRequest(host, "https", url), true), `http://${internal}:3000`);
  }
  for (const protocol of ["http", "ftp", "https,http", "https:"]) assert.equal(publicRequestOriginV1(originRequest(codespacesHost, protocol, url), true), `http://${internal}:3000`);
}
assert.equal(publicRequestOriginV1(originRequest("other.app.github.dev", "https", `https://${codespacesHost}/auth/continue`), true), `https://${codespacesHost}`);
console.log("PASS 26F-0: all internal development hosts, strict Codespaces proxy validation, public origin preservation and production isolation");
