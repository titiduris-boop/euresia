import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { PlayerProgressionV1, PlayerProgressionFactsV1 } from "../lib/progression/player-progression-model-v1.ts";

const root = new URL("../", import.meta.url);
const serverState = {
  user: { id: "player" } as { id: string } | null,
  onboarding: { completed_at: "2026-10-01" } as { completed_at: string } | null,
  diagnostic: { id: "diagnostic" } as { id: string } | null,
  onboardingError: false, diagnosticError: false, progressionCalls: 0,
  progression: null as PlayerProgressionV1 | null,
  knowledge: null as import("../lib/progression/player-knowledge-model-v1.ts").PlayerKnowledgeV1 | null,
  knowledgeCalls: 0,
  progressionGate: null as Promise<void> | null,
  sessionReads: 0,
  knowledgeAsOf: undefined as string | undefined,
};
(globalThis as Record<string, unknown>).__homeTest = serverState;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/image") return { url: "data:text/javascript," + encodeURIComponent(`import mod from ${JSON.stringify(new URL('../node_modules/next/image.js', import.meta.url).href)}; export default mod.default;`), shortCircuit: true };
    if (specifier === "next/link") return nextResolve("next/link.js", context);
    const mocks: Record<string, string> = {
      "next/cache": "export const cacheLife = () => {};";,
      "next/headers": "export const cookies = async () => ({get: () => undefined});",
      "next/navigation": 'export const redirect = path => { throw new Error("redirect:" + path); }; export const useRouter = () => ({ replace: () => {}, push: () => {}, prefetch: () => {}, refresh: () => {}, back: () => {}, forward: () => {} });',
      "@/lib/progression/player-knowledge-v1": "export const getPlayerKnowledgeV1 = async (asOf) => { const s = globalThis.__homeTest; s.knowledgeCalls++; s.knowledgeAsOf = asOf; return s.knowledge; };",
      "@/lib/progression/player-progression-v1": "export const getPlayerProgressionV1 = async () => { const s = globalThis.__homeTest; s.progressionCalls++; if(s.progressionGate) await s.progressionGate; return s.progression; };",
      "@/lib/supabase/server": `export const createClient = async () => ({
        auth: { getUser: async () => ({data: {user: globalThis.__homeTest.user}}) },
        from: table => {
          const chain = { select: () => chain, eq: () => chain, limit: () => chain, in: () => chain, order: () => chain,
            maybeSingle: async () => { const s = globalThis.__homeTest; if(table === "learning_sessions") s.sessionReads++;
              return table === "learning_sessions" ? {data: null, error: null} : table === "profiles" ? {data: {username: "HomePlayer"}, error: null} : table === "user_onboarding_profiles"
                ? {data: s.onboarding, error: s.onboardingError}
                : {data: s.diagnostic, error: s.diagnosticError}; } };
          return chain;
        }
      });`,
    };
    if (mocks[specifier]) return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
    if (specifier === "server-only") return { url: "data:text/javascript,export {};", shortCircuit: true };
    const url = specifier.startsWith("@/") ? new URL(specifier.slice(2), root)
      : specifier.startsWith(".") ? new URL(specifier, context.parentURL) : null;
    if (url && !existsSync(fileURLToPath(url))) {
      for (const extension of [".ts", ".tsx"]) if (existsSync(fileURLToPath(url) + extension)) {
        return { url: pathToFileURL(fileURLToPath(url) + extension).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith(".tsx")) return { format: "module", source: ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
    }).outputText, shortCircuit: true };
    return nextLoad(url, context);
  },
});
const { buildPlayerProgressionV1 } = await import("../lib/progression/player-progression-model-v1.ts");
const { formatHomeDelta, getHomeRatingDeltas, presentHomeRating, getHomeDomainAppearance } = await import("../lib/progression/home-presentation-v1.ts");
const { HomeOverview } = await import("../components/home/home-overview.tsx");
const example: PlayerProgressionV1 = JSON.parse(readFileSync(new URL("../docs/player-progression-v1.example.json", import.meta.url), "utf8"));
const emptyFacts: PlayerProgressionFactsV1 = {
  user_id: "test", as_of: "2026-10-01T12:00:00Z", global_rating: null,
  domains: example.domains.map((domain) => ({ id: domain.domainId, name: domain.name, slug: domain.slug, sort_order: domain.sortOrder })).reverse(),
  domain_ratings: [], histories: [], total_xp: 0, streak: null, knowledge_summaries: [],
};
const render = (progression: PlayerProgressionV1) => renderToStaticMarkup(React.createElement(HomeOverview, { progression }));
const emptyModel = buildPlayerProgressionV1("test", emptyFacts);
const emptyHtml = render(emptyModel);
assert.equal(presentHomeRating(emptyModel.knowledgeRating).value, "—");
assert.equal((emptyHtml.match(/Pas encore estimé/g) ?? []).length, 8);
assert.equal((emptyHtml.match(/home-domain-card/g) ?? []).length, 7);
assert.match(emptyHtml, /Aucune révision en attente/);
assert.doesNotMatch(emptyHtml, /connaissances à revoir|depuis la dernière estimation/);
assert.equal((emptyHtml.match(/<button/g) ?? []).length, 1, "Only the session action in Home content");
assert.match(emptyHtml, /href="\/jeu\/progression"/);
assert.match(emptyHtml, /home-quick-stats/);
assert.equal((emptyHtml.match(/href=/g) ?? []).length, 12, "Daily Challenge, progression, Brain overview, Savoirs and seven direct domain links");
assert.match(emptyHtml, /href="\/jeu\/defi-du-jour"/);
const combinedHtml = renderToStaticMarkup(React.createElement(HomeOverview, {
 progression: emptyModel, dailyChallenge: { status: "completed", score: 850, medal: "Or" },
 yesterdayPodium: React.createElement("section", { "aria-label": "Podium de la veille" }, "PODIUM_FIXTURE"),
}));
assert.equal((combinedHtml.match(/home-daily-challenge-premium/g) ?? []).length, 1, "one shared daily ritual card");
assert.match(combinedHtml, /home-daily-challenge-premium.*home-daily-challenge-header.*home-yesterday-podium.*PODIUM_FIXTURE/s);
assert.doesNotMatch(combinedHtml, /daily-challenge-card-v2/);
for (const text of ["7 questions, 7 domaines", "Terminé", "Voir le résultat", "850", "Médaille Or"]) assert.ok(combinedHtml.includes(text));
assert.match(readFileSync(new URL("../app/protected/page.tsx", import.meta.url), "utf8"), /YesterdayLeaderboardV13 compact embedded/);
let lastPosition = -1;
for (const domain of example.domains) {
  const position = emptyHtml.indexOf(domain.name.replaceAll("&", "&amp;"));
  assert.ok(position > lastPosition, `Read model sortOrder retained: ${domain.name}`);
  lastPosition = position;
  assert.notEqual(getHomeDomainAppearance(domain).token, "--domain-neutral");
}
for (const heading of ["Une nouvelle découverte", "Ta session Express", "Score de culture", "Explore ton cerveau", "Reprends ton apprentissage"]) {
  assert.ok(emptyHtml.includes(heading));
}
assert.ok(emptyHtml.indexOf("Ta session Express") < emptyHtml.indexOf("Score de culture"));
assert.ok(emptyHtml.indexOf("Score de culture") < emptyHtml.indexOf("Niveau 1"));
console.log("✅ Home absent rating, zero due, seven ordered unrated domains, one primary action and hierarchy");

const establishedHtml = render(example);
assert.match(establishedHtml, /Niveau établi/);
assert.match(establishedHtml, /2 connaissances à revoir/);
assert.match(establishedHtml, /1 connaissance à consolider/);
assert.match(establishedHtml, /Une notion peut être maîtrisée et mériter un rappel/);
assert.match(establishedHtml, /↑ \+20/);
assert.doesNotMatch(establishedHtml, /confidence|mastery|depuis le diagnostic/i);
const initial = structuredClone(example);
initial.knowledgeRating.estimateStatus = "initial_estimate";
initial.knowledgeRating.productStatus = "Première estimation";
initial.knowledge.fragileCount = 0;
const initialHtml = render(initial);
assert.match(initialHtml, /Première estimation/);
assert.match(initialHtml, /home-quick-stats/);
assert.match(initialHtml, /href="\/jeu\/progression"/);
assert.doesNotMatch(initialHtml, /encore fragile/);
console.log("✅ Established and initial estimate, due/fragile attention and transversal review explanation");

const rating = structuredClone(example.knowledgeRating);
const originalHistory = structuredClone(rating.history);
assert.deepEqual(getHomeRatingDeltas(rating), { fromPrevious: 20, fromDiagnostic: 40 });
assert.deepEqual(rating.history, originalHistory, "Presentation preserves facts");
rating.history.snapshots[0].modelVersion = "legacy-diagnostic";
rating.history.initialDiagnostic!.modelVersion = "legacy-diagnostic";
assert.deepEqual(getHomeRatingDeltas(rating), { fromPrevious: 20, fromDiagnostic: null });
rating.history.snapshots.at(-2)!.modelVersion = "previous-model";
assert.deepEqual(getHomeRatingDeltas(rating), { fromPrevious: null, fromDiagnostic: null });
assert.deepEqual(rating.evolution, example.knowledgeRating.evolution, "Historical deltas remain unchanged");
rating.history.snapshots.at(-2)!.modelVersion = rating.history.snapshots.at(-1)!.modelVersion;
rating.rating = 999;
assert.equal(getHomeRatingDeltas(rating).fromPrevious, null, "Unaligned current rating");
rating.rating = null;
assert.equal(getHomeRatingDeltas(rating).fromDiagnostic, null);
rating.history.snapshots = [];
assert.equal(getHomeRatingDeltas(rating).fromPrevious, null);
const single = structuredClone(example.knowledgeRating);
single.history.snapshots = single.history.snapshots.slice(-1);
single.evolution.deltaFromPrevious = null;
assert.equal(getHomeRatingDeltas(single).fromPrevious, null);
for (const delta of [0, -12.5]) {
  const valid = structuredClone(example.knowledgeRating);
  valid.evolution.deltaFromPrevious = delta;
  assert.equal(getHomeRatingDeltas(valid).fromPrevious, delta);
}
console.log("✅ KR model compatibility: diagnostic mismatch, previous mismatch, missing and unaligned snapshots, zero/negative deltas");

// Exercise the real async server page inside its Suspense boundary.
const { default: ProtectedPage } = await import("../app/protected/page.tsx");
const boundary = ProtectedPage() as React.ReactElement<{ children: React.ReactElement }>;
const loadHome = boundary.props.children.type as () => Promise<React.ReactElement>;
serverState.progression = example;
serverState.user = null;
await assert.rejects(loadHome(), /redirect:\/auth\/login/);
serverState.user = { id: "player" };
serverState.onboarding = null;
await assert.rejects(loadHome(), /redirect:\/onboarding/);
serverState.onboardingError = true;
await assert.rejects(loadHome(), /Unable to load onboarding state/);
serverState.onboardingError = false;
serverState.onboarding = { completed_at: "2026-10-01" };
serverState.diagnostic = null;
await assert.rejects(loadHome(), /redirect:\/diagnostic/);
serverState.diagnosticError = true;
await assert.rejects(loadHome(), /Unable to load Diagnostic state/);
assert.equal(serverState.progressionCalls, 0, "No progression read before all entry guards pass");
serverState.diagnosticError = false;
serverState.diagnostic = { id: "diagnostic" };
serverState.knowledge = {asOf: example.asOf, nodes: [], summary: emptyModel.knowledge};
assert.equal(serverState.knowledgeCalls, 0, "No canonical read before entry guards");
const historicalBefore = structuredClone(example);
const loadedHomeHtml = renderToStaticMarkup(await loadHome());
assert.match(loadedHomeHtml, /Une nouvelle découverte/);
assert.match(loadedHomeHtml, /DÉFI DU JOUR/);
assert.match(loadedHomeHtml, /href="\/jeu\/defi-du-jour"/);
assert.deepEqual(example, historicalBefore, "21A read model remains unchanged");
assert.equal(serverState.knowledgeCalls, 1);
assert.equal(serverState.progressionCalls, 1);
console.log("✅ Real Home server page preserves auth/onboarding/Diagnostic guards and reads progression after guards");

// Hold progression pending: active session must start independently, while knowledge waits for asOf.
let releaseProgression!: () => void;
serverState.progressionGate = new Promise<void>(resolve => { releaseProgression = resolve; });
const priorSessions = serverState.sessionReads;
const priorKnowledge = serverState.knowledgeCalls;
const concurrentHome = loadHome();
await new Promise(resolve => setImmediate(resolve));
assert.equal(serverState.sessionReads, priorSessions + 1, "Active session runs while progression is pending");
assert.equal(serverState.knowledgeCalls, priorKnowledge, "Knowledge waits for the progression snapshot");
releaseProgression();
await concurrentHome;
assert.equal(serverState.knowledgeAsOf, example.asOf, "Exact snapshot asOf preserved");
serverState.progressionGate = null;
assert.doesNotMatch(emptyHtml, /Bonjour, place à la curiosité/);
console.log("✅ Home independent session read overlaps progression; knowledge retains exact asOf");

for (const [delta, label] of [[6.76, "↑ +6,76"], [-4.59, "↓ −4,59"], [0, "→ Stable"]] as const) assert.equal(formatHomeDelta(delta), label);
