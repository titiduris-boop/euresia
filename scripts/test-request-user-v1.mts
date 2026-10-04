// Run with: node --conditions=react-server scripts/test-request-user-v1.mts
import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import React from "react";

const scopes = new AsyncLocalStorage<{
  user: { id: string } | null; error: Error | null; calls: number;
  cache: Map<unknown, unknown>;
}>();
(globalThis as Record<string, unknown>).__requestAuthScopes = scopes;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return { url: "data:text/javascript,export {};", shortCircuit: true };
    if (specifier === "@/lib/supabase/server") return {
      url: "data:text/javascript," + encodeURIComponent(`export const createClient = async () => ({auth: {getUser: async () => {
        const scope = globalThis.__requestAuthScopes.getStore(); scope.calls++;
        await new Promise(resolve => setImmediate(resolve));
        return {data: {user: scope.user}, error: scope.error};
      }}});`), shortCircuit: true,
    };
    if (specifier.startsWith("@/")) {
      const url = new URL("../" + specifier.slice(2) + ".ts", import.meta.url);
      if (existsSync(fileURLToPath(url))) return { url: url.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
// Use the real React server cache with independent renderer-owned request stores.
// This exercises cache lifetime/identity without authenticating a real player.
const internals = (React as unknown as {
  __SERVER_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE: {
    A: null | { getCacheForType: (factory: () => unknown) => unknown };
  };
}).__SERVER_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
assert.ok(internals, "Requires React server condition");
const previous = internals.A;
internals.A = { getCacheForType(factory) {
  const scope = scopes.getStore()!;
  if (!scope.cache.has(factory)) scope.cache.set(factory, factory());
  return scope.cache.get(factory);
}};
const { getRequestUserV1 } = await import("../lib/auth/request-user-v1.ts");
async function request(id: string | null, error: Error | null = null) {
  const scope = {user: id ? {id} : null, error, calls: 0, cache: new Map()};
  return scopes.run(scope, async () => {
    const first = getRequestUserV1();
    assert.equal(first, getRequestUserV1(), "One shared validated promise in a request");
    const results = await Promise.all([first, getRequestUserV1(), getRequestUserV1(), getRequestUserV1()]);
    assert.equal(scope.calls, 1, "Exactly one Supabase getUser validation per render request");
    for (const result of results) {
      assert.equal(result.data.user?.id ?? null, id);
      assert.equal(result.error, error, "Error result preserved for caller-specific behavior");
    }
    return results[0];
  });
}
try {
  const [a, b] = await Promise.all([request("player-a"), request("player-b")]);
  assert.notEqual(a, b, "Concurrent players do not share cached results");
  assert.notEqual(a, await request("player-a"), "Next request revalidates even the same player");
  await request(null);
  await request(null, new Error("Expired auth"));
  // Outside an RSC dispatcher, React cache deliberately does not persist values.
  internals.A = null;
  await scopes.run({user: {id: "uncached"}, error: null, calls: 0, cache: new Map()}, async () => {
    await getRequestUserV1(); await getRequestUserV1();
    assert.equal(scopes.getStore()!.calls, 2);
  });
} finally { internals.A = previous; }
console.log("PASS real React request cache: one validation, concurrent player isolation, fresh request, anonymous/error preservation and no global cache");
