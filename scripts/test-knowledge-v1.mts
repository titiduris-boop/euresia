import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { state } from "./player-progression-test-runtime.mts";
// This suite uses frozen legacy knowledge fixtures; the independent V3 tests cover the live catalog.
// Avoid loading the production V3 selection API through this intentionally minimal mock transport.
process.env.CONTENT_CATALOG_V3 = "0";
import type { PlayerKnowledgeFactsV1 } from "../lib/progression/player-knowledge-model-v1.ts";

const { buildPlayerKnowledgeV1 } = await import("../lib/progression/player-knowledge-model-v1.ts");
const { getPlayerKnowledgeV1 } = await import("../lib/progression/player-knowledge-v1.ts");
const { filterKnowledge, parseKnowledgeFilter, parseKnowledgeDomain, knowledgeFilterHref, knowledgeTrainingPath } = await import("../lib/progression/knowledge-presentation-v1.ts");
const { KnowledgeOverview } = await import("../components/knowledge/knowledge-overview.tsx");
const asOf = "2026-10-01T12:00:00Z";
const facts: PlayerKnowledgeFactsV1 = {user_id: "player", as_of: asOf, nodes: []};
const render = (input = facts, filter = "all" as ReturnType<typeof parseKnowledgeFilter>) => renderToStaticMarkup(
  React.createElement(KnowledgeOverview, {knowledge: buildPlayerKnowledgeV1("player", input), filter}));
assert.match(render(), /Tes premières sessions/);
const base = {
  knowledge_node_id: "technical-node", slug: "nantes", title: "L’édit de Nantes",
  domain: {slug: "history", name: "Histoire", sort_order: 1, is_active: true},
  theme: {slug: "france", name: "Histoire de France", sort_order: 1},
  chapter: {slug: "religion", name: "Guerres de Religion", sort_order: 1},
  current_state: "learning" as const, next_review_at: null, last_seen_at: "2026-09-30T12:00:00Z",
  canonical_approved: true, available: true, mission_id: "technical-mission", active_session_id: null,
};
facts.nodes = [
  {...base, knowledge_node_id: "technical-mastered", slug: "b", current_state: "mastered", next_review_at: asOf, mission_id: "technical-mission"},
  {...base, knowledge_node_id: "technical-learning", slug: "c"},
  {...base, knowledge_node_id: "technical-fragile", slug: "a", current_state: "fragile", next_review_at: "2026-10-02T12:00:00Z"},
  {...base, knowledge_node_id: "technical-mastered-future", slug: "d", current_state: "mastered", next_review_at: "2026-10-02T12:00:00Z"},
];
const model = buildPlayerKnowledgeV1("player", facts);
assert.deepEqual(model.summary, {totalSeen: 4, masteredCount: 2, fragileCount: 1, learningCount: 1, reviewDueCount: 1});
assert.deepEqual(model.nodes.map((n) => n.slug), ["b", "a", "c", "d"]);
assert.deepEqual(buildPlayerKnowledgeV1("player", {...facts, nodes: [...facts.nodes].reverse()}), model);
assert.equal(model.nodes[0].reviewDue, true);
assert.equal(model.nodes[1].reviewDue, false);
for (const [filter, count] of [["review", 1], ["fragile", 1], ["learning", 1], ["mastered", 2], ["all", 4]] as const) {
  assert.equal(filterKnowledge(model.nodes, filter).length, count);
  assert.match(render(facts, filter), new RegExp(`<a[^>]*aria-current="page"[^>]*href="/jeu/savoirs\\?filter=${filter}"`));
}
assert.equal(parseKnowledgeFilter(["review"]), "all");
assert.equal(parseKnowledgeFilter("unknown"), "all");
assert.equal(parseKnowledgeDomain("history",["history","sport"]),"history");
assert.equal(parseKnowledgeDomain("unknown",["history","sport"]),"all");
assert.equal(parseKnowledgeDomain(["history"],["history"]),"all");
assert.equal(knowledgeFilterHref("review","history"),"/jeu/savoirs?filter=review&domain=history");
const scoped=[...model.nodes,{...model.nodes[1],knowledgeNodeId:"sport-test",domain:{...model.nodes[1].domain,slug:"sport",name:"Sport"}}];
assert.equal(filterKnowledge(scoped,"all","sport").length,1);
assert.equal(filterKnowledge(scoped,"review","sport").length,0);
assert.equal(filterKnowledge(scoped,"mastered","history").length,2);
const filteredHtml=renderToStaticMarkup(React.createElement(KnowledgeOverview,{knowledge:buildPlayerKnowledgeV1("player",{...facts,nodes:[...facts.nodes,{...base,knowledge_node_id:"sports-test",domain:{...base.domain,slug:"sport",name:"Sport",sort_order:2}}]}),filter:"learning",domain:"sport"}));
// URL composition is asserted as a pure function above. SSR renders links with
// Next-specific escaping, so verify the controls and domain label independently.
assert.ok(filteredHtml.includes("Sport"));
assert.match(filteredHtml,/aria-current="page"/);
assert.equal(knowledgeFilterHref("learning","sport"),"/jeu/savoirs?filter=learning&domain=sport");
assert.match(filteredHtml,/aria-label="Filtrer par domaine"/);

assert.equal(model.nodes[0].domain.name, "Histoire");
assert.equal(model.nodes[0].theme.name, "Histoire de France");
assert.equal(knowledgeTrainingPath(model.nodes[0]), "/jeu/savoirs/entrainement/history/france/religion/b");
const html = render();
const reviewCtaHtml = renderToStaticMarkup(React.createElement(KnowledgeOverview, {knowledge: model, filter: "all", reviewEligibleCount: 3}));
assert.match(reviewCtaHtml, /3 notions méritent ton attention/);
assert.match(reviewCtaHtml, /Réviser mes priorités/);
for (const filter of ["review", "fragile", "learning", "mastered", "all"]) assert.match(reviewCtaHtml, new RegExp(`filter=${filter}`));
assert.match(html, /Maîtrisé.*Révision à faire/);
assert.match(html, /Prochaine révision/);
assert.match(html, /S’entraîner/);
assert.doesNotMatch(html, /Cette notion n’est pas encore disponible à l’entraînement/);
assert.doesNotMatch(html, /technical-|mastery|confidence|[0-9a-f]{8}-[0-9a-f-]{27}/i);
assert.doesNotMatch(JSON.stringify(model), /"mastery"|"confidence"/);
assert.throws(() => buildPlayerKnowledgeV1("other", facts), /ownership/);
const inactive = buildPlayerKnowledgeV1("player", {...facts, nodes: [{...facts.nodes[0], available: false, domain: {...base.domain, is_active: false}}]});
assert.equal(inactive.nodes.length, 0);
assert.equal(inactive.summary.totalSeen, 0, "Inactive historical content remains internal");

state.facts = facts;
assert.deepEqual(await getPlayerKnowledgeV1(), model);
assert.equal(state.calls.at(-1)?.name, "get_player_knowledge_facts_v1");
assert.equal(state.calls.at(-1)?.p_user_id, "player");
const catalog = JSON.parse(readFileSync(new URL("../content/trainable-knowledge-catalog-v1.json", import.meta.url), "utf8"));
assert.deepEqual((state.calls.at(-1) as unknown as {p_catalog: unknown}).p_catalog, catalog);
state.user = {id: "other"};
await assert.rejects(getPlayerKnowledgeV1(), /ownership/);
state.user = null;
const calls = state.calls.length;
await assert.rejects(getPlayerKnowledgeV1(), /Authentication/);
assert.equal(state.calls.length, calls);
state.user = {id: "player"}; state.rpcError = new Error("Read failed");
await assert.rejects(getPlayerKnowledgeV1(), /Read failed/);
state.rpcError = null; state.facts = null;
await assert.rejects(getPlayerKnowledgeV1(), /Unable to load/);
state.facts = facts;

const {default: Page} = await import("../app/protected/knowledge/page.tsx");
const element = Page({searchParams: Promise.resolve({filter: "review"})});
const child = element.props.children;
const content = child.type as (props: typeof child.props) => Promise<React.ReactElement>;
assert.match(renderToStaticMarkup(await content(child.props)), /aria-current="page"/);
state.onboarding = false;
await assert.rejects(content(child.props), /redirect:\/onboarding/);
state.onboarding = true; state.diagnostic = false;
await assert.rejects(content(child.props), /redirect:\/diagnostic/);
state.diagnostic = true;

const {default: Train} = await import("../app/protected/knowledge/train/[...nodePath]/page.tsx");
const train = (nodePath: string[]) => {
  const child = Train({params: Promise.resolve({nodePath})}).props.children;
  return (child.type as (props: typeof child.props) => Promise<never>)(child.props);
};
await assert.rejects(train(["history", "france", "religion", "b"]), /redirect:\/missions\/technical-mission/);
await assert.rejects(train(["history", "france", "religion", "unknown"]), /notFound/);
await assert.rejects(train(["history", "wrong", "religion", "b"]), /notFound/);
await assert.rejects(train(["history"]), /notFound/);
facts.nodes[0].active_session_id = "technical-session";
await assert.rejects(train(["history", "france", "religion", "b"]), /redirect:\/express\/continue\?sessionId=technical-session/);
state.user = null;
await assert.rejects(train(["history", "france", "religion", "b"]), /redirect:\/auth\/login/);

const sql = readFileSync(new URL("../supabase/migrations/20261001140000_trainable_player_knowledge_v1.sql", import.meta.url), "utf8");
assert.match(sql, /where s.user_id = p_user_id/);
assert.match(sql, /ls.user_id = p_user_id/);
assert.match(sql, /stable security invoker/);
assert.match(sql, /from public, anon, authenticated/);
assert.match(sql, /to service_role/);
assert.doesNotMatch(sql, /\b(insert|update|delete)\b|\bmastery\b|\bconfidence\b/i);
assert.match(sql, /jsonb_to_recordset\(p_catalog\)/);
assert.match(sql, /count\(distinct i.id\)/);
for (const broken of [
  {...base, canonical_approved: false},
  {...base, mission_id: null},
  {...base, available: false},
]) assert.equal(buildPlayerKnowledgeV1("player", {...facts, nodes: [broken]}).nodes.length, 0);
const runtimeFallback = {...model, nodes: [{...model.nodes[0], missionId: null}]};
assert.match(renderToStaticMarkup(React.createElement(KnowledgeOverview, {knowledge: runtimeFallback, filter: "all"})), /Cette notion n’est pas encore disponible à l’entraînement/);
console.log("✅ 21D: empty, states, due boundary/future, deterministic filters/taxonomy, safe HTML, unavailable/available Missions, ownership/auth/errors, guarded pages and lifecycle navigation");
