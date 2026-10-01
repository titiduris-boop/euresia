import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { state } from "./player-progression-test-runtime.mts";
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
const domains = presentBrainDomains(empty);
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
assert.equal((html.match(/home-domain-card/g) ?? []).length, 7);
for (const domain of domains) assert.ok(html.includes(`href="${domain.href}"`));
assert.match(html, /Politique &amp; Institutions/);
assert.match(html, /Arts &amp; Culture/);
assert.match(html, /Ton niveau de culture générale en un coup d’œil/);
assert.doesNotMatch(html, /%|<svg|<img|domainId|mastery|confidence|[0-9a-f]{8}-[0-9a-f-]{27}/i);
assert.doesNotMatch(JSON.stringify(domains), /domainId|evidenceCount|snapshots/);
const populated = presentBrainDomains(example);
assert.deepEqual(populated[0].knowledge, example.domains[0].knowledge);
assert.equal(populated[0].intensityLabel, "Connaissances en développement");
const consolidated = structuredClone(example);
consolidated.domains[0].knowledge = {totalSeen: 4, masteredCount: 3, fragileCount: 1, learningCount: 0, reviewDueCount: 1};
assert.equal(presentBrainDomains(consolidated)[0].intensity, "consolidated");

const knowledgeFacts: PlayerKnowledgeFactsV1 = {user_id: "player", as_of: facts.as_of, nodes: []};
const base = {knowledge_node_id: "technical-node", slug: "node", title: "Connaissance",
  domain: {slug: "history", name: "Histoire", sort_order: 1, is_active: true},
  theme: {slug: "france", name: "Histoire de France", sort_order: 2},
  chapter: {slug: "chapter", name: "Chapitre", sort_order: 1},
  current_state: "learning" as const, next_review_at: null, last_seen_at: null,
  available: true, mission_id: null, active_session_id: null};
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
assert.match(detailHtml, /href="\/protected\/brain"/);
assert.match(detailHtml, /href="\/protected"/);
assert.match(detailHtml, /Histoire de France/);
assert.doesNotMatch(detailHtml, /%|technical-|mastery|confidence/i);
assert.match(renderToStaticMarkup(React.createElement(BrainDomainOverview, {domain: domains[0], themes: []})), /pas encore rencontré/);
const renderer = readFileSync(new URL("../components/brain/brain-domain-modules.tsx", import.meta.url), "utf8");
assert.match(renderer, /VISUAL PLACEHOLDER UNTIL FIGMA BRAIN ASSET/);
assert.doesNotMatch(renderer, /<svg|<path|<img|\.png|polygon|clipPath/i);

state.facts = knowledgeFacts; state.progressionFacts = facts;
const {default: Page} = await import("../app/protected/brain/page.tsx");
const child = Page().props.children;
const load = child.type as () => Promise<React.ReactElement>;
assert.equal(renderToStaticMarkup(await load()), html);
assert.equal(state.calls.length, 1, "Brain overview only needs aggregates");
state.user = null;
await assert.rejects(load(), /redirect:\/auth\/login/);
assert.equal(state.calls.length, 1);
state.user = {id: "player"};
const {default: Detail} = await import("../app/protected/brain/[domainSlug]/page.tsx");
const detail = (domainSlug: string) => {
  const child = Detail({params: Promise.resolve({domainSlug})}).props.children;
  return (child.type as (props: typeof child.props) => Promise<React.ReactElement>)(child.props);
};
assert.equal(renderToStaticMarkup(await detail("history")), detailHtml);
assert.equal(state.calls.filter((c) => c.name === "get_player_knowledge_facts_v1").length, 1);
await assert.rejects(detail("unknown"), /notFound/);
assert.equal(state.calls.filter((c) => c.name === "get_player_knowledge_facts_v1").length, 1, "Invalid domain does not read Nodes");
state.onboarding = false;
await assert.rejects(detail("history"), /redirect:\/onboarding/);
state.onboarding = true; state.diagnostic = false;
await assert.rejects(detail("history"), /redirect:\/diagnostic/);
console.log("✅ 21E: seven domains, unrated/unseen, actual theme counters, tokens/intensity labels, long names, safe replaceable renderer, navigation and guarded routes");
