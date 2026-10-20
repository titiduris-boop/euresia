import { registerHooks } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import type { PlayerKnowledgeFactsV1 } from "../lib/progression/player-knowledge-model-v1.ts";
import type { PlayerProgressionFactsV1 } from "../lib/progression/player-progression-model-v1.ts";

export const state = {
  user: { id: "player" } as { id: string } | null,
  authError: null as Error | null, rpcError: null as Error | null,
  facts: null as PlayerKnowledgeFactsV1 | null,
  progressionFacts: null as PlayerProgressionFactsV1 | null,
  calls: [] as { name: string; p_user_id: string }[],
  claimResult: "claimed",
  onboarding: true, diagnostic: true, username: "Player_21" as string | null,
};
(globalThis as Record<string, unknown>).__step21 = state;
const root = new URL("../", import.meta.url);
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/image") return { url: "data:text/javascript," + encodeURIComponent(`import mod from ${JSON.stringify(new URL('../node_modules/next/image.js', import.meta.url).href)}; export default mod.default;`), shortCircuit: true };
    if (specifier === "next/link") return nextResolve("next/link.js", context);
    const mocks: Record<string, string> = {
      "server-only": "export {};",
    "next/cache": "export const cacheLife = () => {};";
      "next/headers": "export const cookies = async () => ({get: () => undefined});",
      "next/navigation": `export const redirect = path => {throw new Error('redirect:' + path)};
        export const notFound = () => {throw new Error('notFound')};`,
      "@/lib/supabase/server": `export const createClient = async () => ({
        auth: {getUser: async () => ({data: {user: globalThis.__step21.user}, error: globalThis.__step21.authError})},
        from: table => { const chain = {select: () => chain, eq: () => chain, limit: () => chain,
          maybeSingle: async () => ({data: table === 'profiles' ? {username: globalThis.__step21.username} : table === 'user_onboarding_profiles'
            ? (globalThis.__step21.onboarding ? {completed_at: '2026-10-01'} : null)
            : (globalThis.__step21.diagnostic ? {id: 'diagnostic'} : null)})}; return chain; }
      });`,
      "@/lib/supabase/admin": `export const createAdminClient = () => ({from: () => { const chain = {select: () => chain, eq: () => chain, in: () => chain, order: () => chain, limit: () => chain, range: () => chain, maybeSingle: async () => ({data: null, error: null}), then: (resolve, reject) => Promise.resolve({data: [], error: null}).then(resolve, reject)}; return chain; }, rpc: async (name, args) => {
        const s = globalThis.__step21; s.calls.push({name, ...args});
        return {data: name === 'claim_username_v1' ? s.claimResult : name === 'get_player_progression_facts_v1' ? s.progressionFacts : s.facts, error: s.rpcError};
      }});`,
    };
    if (mocks[specifier]) return {url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true};
    const url = specifier.startsWith("@/") ? new URL(specifier.slice(2), root)
      : specifier.startsWith(".") ? new URL(specifier, context.parentURL) : null;
    if (url && !existsSync(fileURLToPath(url))) {
      for (const extension of [".ts", ".tsx"]) if (existsSync(fileURLToPath(url) + extension)) {
        return {url: pathToFileURL(fileURLToPath(url) + extension).href, shortCircuit: true};
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith(".tsx")) return {format: "module", source: ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      compilerOptions: {jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext},
    }).outputText, shortCircuit: true};
    return nextLoad(url, context);
  },
});
