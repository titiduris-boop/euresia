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
};
(globalThis as Record<string, unknown>).__homeTest = serverState;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/link") return nextResolve("next/link.js", context);
    const mocks: Record<string, string> = {
      "next/headers": "export const cookies = async () => ({get: () => undefined});",
      "next/navigation": 'export const redirect = path => { throw new Error("redirect:" + path); };',
      "@/lib/progression/player-progression-v1": "export const getPlayerProgressionV1 = async () => { const s = globalThis.__homeTest; s.progressionCalls++; return s.progression; };",
      "@/lib/supabase/server": `export const createClient = async () => ({
        auth: { getUser: async () => ({data: {user: globalThis.__homeTest.user}}) },
        from: table => {
          const chain = { select: () => chain, eq: () => chain, limit: () => chain,
            maybeSingle: async () => { const s = globalThis.__homeTest;
              return table === "profiles" ? {data: {username: "HistoryPlayer"}, error: null} : table === "user_onboarding_profiles"
                ? {data: s.onboarding, error: s.onboardingError}
                : {data: s.diagnostic, error: s.diagnosticError}; } };
          return chain;
        }
      });`,
    };
    if (specifier === "next/image") return { url: "data:text/javascript," + encodeURIComponent(`import mod from ${JSON.stringify(new URL('../node_modules/next/image.js', import.meta.url).href)}; export default mod.default;`), shortCircuit: true };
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
const { presentRatingHistory, formatRatingTrend } = await import("../lib/progression/rating-history-presentation-v1.ts");
const { ProgressionOverview } = await import("../components/progression/progression-overview.tsx");
const { RatingHistoryChart } = await import("../components/progression/rating-history-chart.tsx");
const example: PlayerProgressionV1 = JSON.parse(readFileSync(new URL("../docs/player-progression-v1.example.json", import.meta.url), "utf8"));
type Rating = PlayerProgressionV1["knowledgeRating"];
function rating(values: number[], versions = values.map(() => "v0.1"), current: number | null = values.at(-1) ?? null): Rating {
  const result = structuredClone(example.knowledgeRating);
  result.rating = current;
  result.history.snapshots = values.map((value, index) => ({
    id: `technical-snapshot-${index}`, date: `2026-09-${String(index + 1).padStart(2, "0")}T12:00:00Z`,
    rating: value, modelVersion: versions[index], sourceType: index === 0 ? "diagnostic" : "mission",
    estimateStatus: "initial_estimate",
  }));
  result.history.initialDiagnostic = result.history.snapshots[0] ?? null;
  result.history.hasMore = false;
  return result;
}
const render = (value: Rating) => renderToStaticMarkup(React.createElement(ProgressionOverview, {
  progression: { ...example, knowledgeRating: value },
}));
const renderChart = (value: Rating) => renderToStaticMarkup(React.createElement(RatingHistoryChart, { points: presentRatingHistory(value).points }));
const present = (values: number[], versions?: string[], current?: number | null) => presentRatingHistory(rating(values, versions, current));

assert.deepEqual(present([356, 357, 351]).points.map((p) => p.rating), [356, 357, 351]);
const changed = rating([458, 356, 357, 351], ["v0", "v0.1", "v0.1", "v0.1"]);
const before = structuredClone(changed);
assert.deepEqual(presentRatingHistory(changed).points.map((p) => p.rating), [356, 357, 351]);
assert.equal(presentRatingHistory(changed).delta, -6);
assert.deepEqual(changed, before, "Pure presentation leaves read model and existing deltas unchanged");
assert.deepEqual(present([400, 450, 440, 460], ["v1", "v1", "v2", "v1"]).points.map((p) => p.rating), [460], "Contiguous segment only, even when a version returns");
assert.equal(present([458, 356], ["v0", "v0.1"]).delta, null, "No diagnostic/current comparison across models");
assert.equal(present([330, 350]).delta, 20);
assert.equal(present([330, 310]).delta, -20);
assert.equal(present([330, 330]).delta, 0);
assert.equal(present([0, 0]).delta, 0);
assert.equal(present([330, 330.25]).delta, 0.25);
for (const [delta, label] of [[20, "+20"], [-20, "−20"], [6.76, "+6,76"], [-4.59, "−4,59"], [0, "Stable"], [null, "Pas assez de recul"]] as const) {
  assert.equal(formatRatingTrend(delta), label);
}
assert.deepEqual(present([]).points, []);
assert.equal(present([]).delta, null);
assert.deepEqual(present([], [], 330).points, []);
assert.match(render(rating([], [], 330)), /330.*score de culture est disponible/s);
assert.match(render(rating([])), /Tes sessions permettront de construire ton estimation/);
assert.equal(present([330]).points.length, 1);
assert.equal(present([330]).delta, null);
assert.match(render(rating([330])), /Une seule estimation comparable/);
const initialRating = rating([330]);
initialRating.estimateStatus = "initial_estimate";
initialRating.productStatus = "Première estimation";
assert.match(render(initialRating), /Première estimation/);
assert.match(render(rating([330, 350])), /Niveau établi/);
assert.equal((renderChart(rating([330])).match(/<circle/g) ?? []).length, 1);
assert.doesNotMatch(renderChart(rating([330])), /<polyline/);
assert.deepEqual(present([330, 350], undefined, 330).points, [], "Do not search for an older matching value");
assert.equal(present([330, 350], undefined, 330).delta, null);
assert.deepEqual(present([330, 350], undefined, null).points, []);
assert.match(render(rating([330, 350], undefined, 999)), /L’évolution de ton score n’est pas encore disponible/);
console.log("✅ Final contiguous segment, model boundaries, positive/negative/zero, absent history, single point and unaligned current");

const unordered = rating([330, 350, 340]);
unordered.history.snapshots.reverse();
assert.deepEqual(presentRatingHistory(unordered).points.map((p) => p.rating), [330, 350, 340]);
const tied = rating([330, 350, 340]);
tied.history.snapshots.forEach((snapshot) => { snapshot.date = "2026-09-01T12:00:00Z"; });
tied.history.snapshots.reverse();
assert.deepEqual(presentRatingHistory(tied).points.map((p) => p.rating), [330, 350, 340], "Date ties follow the read model ID ordering");
assert.equal(present([330, 350]).hasModelChange, false);
assert.equal(presentRatingHistory(changed).hasModelChange, true);
const outOfWindow = rating([356, 357]);
outOfWindow.history.initialDiagnostic = changed.history.initialDiagnostic;
outOfWindow.history.hasMore = true;
assert.equal(presentRatingHistory(outOfWindow).hasModelChange, true, "Diagnostic outside window still detects model change");
assert.match(render(outOfWindow), /historique est récent et partiel/);
const { GlobalRatingHistory } = await import("../components/progression/global-rating-history.tsx");
assert.match(render(changed), /Les évolutions comparent deux estimations calculées selon la même méthode/);
assert.doesNotMatch(renderToStaticMarkup(React.createElement(GlobalRatingHistory, { rating: rating([330, 350]) })), /Les évolutions comparent deux estimations calculées selon la même méthode/);
assert.doesNotMatch(render(changed), /458|107 KR|v0|technical-snapshot/);

const chartHtml = renderToStaticMarkup(React.createElement(RatingHistoryChart, { points: presentRatingHistory(changed).points }));
assert.equal((chartHtml.match(/<circle/g) ?? []).length, 3);
assert.equal((chartHtml.match(/<polyline/g) ?? []).length, 1);
assert.match(chartHtml, /role="img".*aria-labelledby=/);
assert.match(chartHtml, /<title.*Évolution récente/);
assert.match(chartHtml, /<desc/);
assert.match(chartHtml, /3 estimations comparables, de 356/);
assert.match(chartHtml, /<figcaption/);
assert.match(chartHtml, /<ol/);
const longHistory = rating(Array.from({ length: 100 }, (_, index) => 330 + index % 3));
longHistory.history.snapshots.forEach((snapshot, index) => { snapshot.date = new Date(Date.UTC(2026, 0, index + 1)).toISOString(); });
assert.equal((renderChart(longHistory).match(/<circle/g) ?? []).length, 100);
assert.doesNotMatch(render(longHistory), /NaN|Infinity/);
console.log("✅ Chronology, version note including out-of-window diagnostic, partial history and accessible real-point SVG");

const emptyFacts: PlayerProgressionFactsV1 = {
  user_id: "player", as_of: "2026-10-01T12:00:00Z", global_rating: null,
  domains: example.domains.map((domain) => ({ id: domain.domainId, name: domain.name, slug: domain.slug, sort_order: domain.sortOrder })).reverse(),
  domain_ratings: [], histories: [], total_xp: 0, streak: null, knowledge_summaries: [],
};
const emptyModel = buildPlayerProgressionV1("player", emptyFacts);
const domainHtml = renderToStaticMarkup(React.createElement(ProgressionOverview, { progression: emptyModel }));
assert.equal((domainHtml.match(/home-domain-card/g) ?? []).length, 7);
assert.equal((domainHtml.match(/Pas encore estimé/g) ?? []).length, 8);
let last = -1;
for (const domain of example.domains) {
  const position = domainHtml.indexOf(domain.name.replaceAll("&", "&amp;"));
  assert.ok(position > last);
  last = position;
}
const domainModel = structuredClone(emptyModel);
Object.assign(domainModel.domains[0], rating([330, 350], undefined, null));
Object.assign(domainModel.domains[1], rating([458, 356], ["v0", "v0.1"]));
Object.assign(domainModel.domains[2], rating([330, 350]));
Object.assign(domainModel.domains[3], rating([330, 310]));
Object.assign(domainModel.domains[4], rating([330, 330]));
domainModel.domains[2].history.hasMore = true;
const mixedHtml = renderToStaticMarkup(React.createElement(ProgressionOverview, { progression: domainModel }));
assert.equal(presentRatingHistory(domainModel.domains[0]).delta, null, "Historical domain with null current");
assert.equal(presentRatingHistory(domainModel.domains[1]).delta, null);
assert.match(mixedHtml, /Mode de calcul mis à jour/);
assert.match(mixedHtml, /\+20/);
assert.match(mixedHtml, /−20/);
assert.match(mixedHtml, /Stable/);
assert.match(mixedHtml, /Historique récent et partiel/);
// Player XP remains in its own hero; the KR panel never mixes the two measures.

assert.doesNotMatch(renderToStaticMarkup(React.createElement(GlobalRatingHistory, { rating: domainModel.knowledgeRating })), /XP|streak/i);
assert.doesNotMatch(mixedHtml, /confidence|mission_run_id|diagnostic_run_id|modelVersion|technical-snapshot|v0\.1/i);
for (const domain of domainModel.domains) assert.ok(!mixedHtml.includes(domain.domainId), "No domain IDs in HTML");
const exampleHtml = render(example.knowledgeRating);
for (const snapshot of example.knowledgeRating.history.snapshots) assert.ok(!exampleHtml.includes(snapshot.id), "No snapshot IDs in HTML");
assert.doesNotMatch(exampleHtml, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
assert.equal((mixedHtml.match(/href=/g) ?? []).length, 1, "League action; persistent navigation supplies Home and domains are not links");
console.log("✅ Seven domains retain product order, absent/null-current ratings, textual neutral trends and no technical IDs");

const { default: ProgressionPage } = await import("../app/protected/progression/page.tsx");
const boundary = ProgressionPage() as React.ReactElement<{ children: React.ReactElement }>;
const load = boundary.props.children.type as () => Promise<React.ReactElement>;
serverState.progression = example;
serverState.user = null;
await assert.rejects(load(), /redirect:\/auth\/login/);
serverState.user = { id: "player" };
serverState.onboarding = null;
await assert.rejects(load(), /redirect:\/onboarding/);
serverState.onboardingError = true;
await assert.rejects(load(), /Unable to load onboarding state/);
serverState.onboardingError = false;
serverState.onboarding = { completed_at: "2026-10-01" };
serverState.diagnostic = null;
await assert.rejects(load(), /redirect:\/diagnostic/);
serverState.diagnosticError = true;
await assert.rejects(load(), /Unable to load Diagnostic state/);
assert.equal(serverState.progressionCalls, 0);
serverState.diagnosticError = false;
serverState.diagnostic = { id: "diagnostic" };
assert.equal(renderToStaticMarkup(await load()), render(example.knowledgeRating));
assert.equal(serverState.progressionCalls, 1);
console.log("✅ Real progression route guards auth → onboarding → Diagnostic before the only progression read");
