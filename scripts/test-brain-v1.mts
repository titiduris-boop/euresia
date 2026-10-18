import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { state } from "./player-progression-test-runtime.mts";
// This suite uses frozen legacy knowledge fixtures; the independent V3 tests cover the live catalog.
// Avoid loading the production V3 selection API through this intentionally minimal mock transport.
process.env.CONTENT_CATALOG_V3 = "0";
import type { PlayerProgressionV1, PlayerProgressionFactsV1 } from "../lib/progression/player-progression-model-v1.ts";
import type { PlayerKnowledgeFactsV1 } from "../lib/progression/player-knowledge-model-v1.ts";

const { buildPlayerProgressionV1 } = await import("../lib/progression/player-progression-model-v1.ts");
const { buildPlayerKnowledgeV1 } = await import("../lib/progression/player-knowledge-model-v1.ts");
const { presentBrainDomains, presentBrainThemes } = await import("../lib/progression/brain-presentation-v1.ts");
const { BrainOverview } = await import("../components/brain/brain-overview.tsx");
const { BrainDomainOverview } = await import("../components/brain/brain-domain-overview.tsx");
const example: PlayerProgressionV1 = JSON.parse(readFileSync(new URL("../docs/player-progression-v1.example.json", import.meta.url), "utf8"));
const facts: PlayerProgressionFactsV1 = {
  user_id: "player", as_of: "2026-10-01T12:00:00Z", global_rating: null,
  domains: example.domains.map((d) => ({id: d.domainId, slug: d.slug, name: d.name, sort_order: d.sortOrder})),
  domain_ratings: [], histories: [], total_xp: 0, streak: null, knowledge_summaries: [],
};
const empty = buildPlayerProgressionV1("player", facts);
const emptyKnowledge = buildPlayerKnowledgeV1("player", {user_id: "player", as_of: facts.as_of, nodes: []});
const domains = presentBrainDomains(empty, emptyKnowledge);
assert.equal(domains.length, 7);
assert.equal(new Set(domains.map((d) => d.slug)).size, 7);
const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
for (const domain of domains) {
  assert.notEqual(domain.colorToken, "--domain-neutral");
  assert.ok(css.includes(domain.colorToken + ":"));
  assert.equal(domain.rating.value, "—");
  assert.equal(domain.rating.status, "Pas encore estimé");
  assert.equal(domain.knowledge.totalSeen, 0);
  assert.equal(domain.intensity, "unseen");
  assert.equal(domain.intensityLabel, "Aucune connaissance vue");
}
const html = renderToStaticMarkup(React.createElement(BrainOverview, {domains}));
assert.equal((html.match(/class="brain-control-v2/g) ?? []).length, 7);
assert.doesNotMatch(html, /<dl|Vues|À revoir<|Maîtrisées/);
for (const domain of domains) assert.ok(html.includes(`href="${domain.href}"`));
assert.match(html, /Politique &amp; Institutions/);
assert.match(html, /Arts &amp; Culture/);
assert.match(html, /Explore tes forces dans les 7 domaines/);
assert.doesNotMatch(html, /domainId|mastery|confidence|[0-9a-f]{8}-[0-9a-f-]{27}/i);
assert.doesNotMatch(JSON.stringify(domains), /domainId|evidenceCount|snapshots/);
const knowledgeFacts: PlayerKnowledgeFactsV1 = {user_id: "player", as_of: facts.as_of, nodes: []};
const base = {knowledge_node_id: "technical-node", slug: "node", title: "Connaissance",
  domain: {slug: "history", name: "Histoire", sort_order: 1, is_active: true},
  theme: {slug: "france", name: "Histoire de France", sort_order: 2},
  chapter: {slug: "chapter", name: "Chapitre", sort_order: 1},
  current_state: "learning" as const, next_review_at: null, last_seen_at: null,
  canonical_approved: true, available: true, mission_id: "technical-mission", active_session_id: null};
knowledgeFacts.nodes = [base,
  {...base, knowledge_node_id: "technical-second", current_state: "mastered", next_review_at: facts.as_of},
  {...base, knowledge_node_id: "technical-third", theme: {slug: "antiquity", name: "Antiquité", sort_order: 1}, current_state: "fragile"},
  {...base, knowledge_node_id: "technical-other", domain: {...base.domain, slug: "sport"}},
];
const knowledge = buildPlayerKnowledgeV1("player", knowledgeFacts);
assert.deepEqual(presentBrainThemes(knowledge, "geography"), []);
const themes = presentBrainThemes(knowledge, "history");
assert.deepEqual(themes.map((t) => t.name), ["Antiquité", "Histoire de France"]);
assert.deepEqual(themes[1].knowledge, {totalSeen: 2, masteredCount: 1, fragileCount: 0, learningCount: 1, reviewDueCount: 1});
assert.equal(themes.reduce((n, t) => n + t.knowledge.totalSeen, 0), 3);
const detailHtml = renderToStaticMarkup(React.createElement(BrainDomainOverview, {domain: domains[0], themes}));
assert.match(detailHtml, /href="\/jeu\/cerveau"/);
assert.doesNotMatch(detailHtml, /href="\/protected\//);
assert.match(detailHtml, /lucide-arrow-left/);
assert.match(detailHtml, /Histoire de France/);
assert.doesNotMatch(detailHtml, /technical-|mastery|confidence/i);
assert.doesNotMatch(detailHtml.replace(/<[^>]*>/g, ""), /%/);
assert.match(renderToStaticMarkup(React.createElement(BrainDomainOverview, {domain: domains[0], themes: []})), /encore exploré aucune notion/);
// Validate the accessible domain controls used by the current Brain explorer.
const renderer = readFileSync(new URL("../components/brain/brain-explorer-v2.tsx", import.meta.url), "utf8");
assert.match(renderer, /DomainIconV1/);
assert.doesNotMatch(renderer, /BrainDomainDialogV2|Tout afficher|showModal/);
assert.equal((html.match(/href="\/jeu\/cerveau\//g)??[]).length,7);
assert.doesNotMatch(renderer, /<img|<image|\.png|clipPath/i);
assert.match(html, /brain-base.webp/);
assert.equal((html.match(/data-zone=/g) ?? []).length, 0);
assert.doesNotMatch(html.replace(/<[^>]*>/g, ""), /%/);

state.facts = knowledgeFacts; state.progressionFacts = facts;
const {default: Page} = await import("../app/protected/brain/page.tsx");
const child = Page().props.children;
const load = child.type as () => Promise<React.ReactElement>;
const populatedDomains = presentBrainDomains(empty, knowledge);
const populatedHtml = renderToStaticMarkup(React.createElement(BrainOverview, {domains: populatedDomains}));
assert.equal(renderToStaticMarkup(await load()), populatedHtml);
assert.equal(state.calls.length, 2, "Brain uses historical KR and canonical knowledge separately");
for (const key of Object.keys(knowledge.summary) as (keyof typeof knowledge.summary)[]) {
  assert.equal(populatedDomains.reduce((sum, d) => sum + d.knowledge[key], 0), knowledge.summary[key]);
}
const consolidatedKnowledge = structuredClone(knowledge);
consolidatedKnowledge.nodes.filter((n) => n.domain.slug === "history").forEach((n) => {n.currentState = "mastered";});
assert.equal(presentBrainDomains(empty, consolidatedKnowledge)[0].intensity, "consolidated");
assert.deepEqual(populatedDomains[0].knowledge, themes.reduce((sum, theme) => {
  for (const key of Object.keys(sum) as (keyof typeof sum)[]) sum[key] += theme.knowledge[key];
  return sum;
}, {...emptyKnowledge.summary}));
assert.deepEqual(presentBrainDomains(example, knowledge)[0].rating, presentBrainDomains(example, emptyKnowledge)[0].rating);
assert.equal(presentBrainDomains(example, emptyKnowledge)[0].knowledge.totalSeen, 0, "21A historical counts never leak into Brain");
state.user = null;
await assert.rejects(load(), /redirect:\/auth\/login/);
assert.equal(state.calls.length, 2);
state.user = {id: "player"};
const {default: Detail} = await import("../app/protected/brain/[domainSlug]/page.tsx");
const detail = (domainSlug: string) => {
  const child = Detail({params: Promise.resolve({domainSlug})}).props.children;
  return (child.type as (props: typeof child.props) => Promise<React.ReactElement>)(child.props);
};
const canonicalDetailHtml = renderToStaticMarkup(React.createElement(BrainDomainOverview, {domain: populatedDomains[0], themes}));
assert.equal(renderToStaticMarkup(await detail("history")), canonicalDetailHtml);
assert.equal(state.calls.filter((c) => c.name === "get_player_knowledge_facts_v1").length, 2);
await assert.rejects(detail("unknown"), /notFound/);
assert.equal(state.calls.filter((c) => c.name === "get_player_knowledge_facts_v1").length, 2, "Invalid domain does not read Nodes");
state.onboarding = false;
await assert.rejects(detail("history"), /redirect:\/onboarding/);
state.onboarding = true; state.diagnostic = false;
await assert.rejects(detail("history"), /redirect:\/diagnostic/);
console.log("✅ 21E: seven domains, unrated/unseen, actual theme counters, tokens/intensity labels, long names, safe replaceable renderer, navigation and guarded routes");
