import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import "./player-progression-test-runtime.mts";
import type { PlayerProgressionV1 } from "../lib/progression/player-progression-model-v1.ts";
import type { PlayerKnowledgeFactsV1 } from "../lib/progression/player-knowledge-model-v1.ts";

const { buildPlayerKnowledgeV1, summarizeKnowledge } = await import("../lib/progression/player-knowledge-model-v1.ts");
const { presentBrainDomains, presentBrainThemes } = await import("../lib/progression/brain-presentation-v1.ts");
const { KnowledgeOverview } = await import("../components/knowledge/knowledge-overview.tsx");
const { BrainOverview } = await import("../components/brain/brain-overview.tsx");
const { BrainDomainOverview } = await import("../components/brain/brain-domain-overview.tsx");
const { HomeOverview } = await import("../components/home/home-overview.tsx");
const { ProgressionOverview } = await import("../components/progression/progression-overview.tsx");
const root = new URL("../", import.meta.url);
const progression: PlayerProgressionV1 = JSON.parse(readFileSync(new URL("docs/player-progression-v1.example.json", root), "utf8"));
const facts: PlayerKnowledgeFactsV1 = {user_id: "player", as_of: progression.asOf, nodes: progression.domains.map((d, i) => ({
  knowledge_node_id: `12345678-1234-4123-8123-${String(i).padStart(12, "0")}`,
  slug: "node", title: i === 0 ? "Comprendre les grandes transformations politiques et les institutions au fil de l’histoire" : `Une connaissance en ${d.name}`,
  domain: {slug: d.slug, name: d.name, sort_order: d.sortOrder, is_active: true},
  theme: {slug: "theme", name: "Repères et grandes idées du domaine", sort_order: 1},
  chapter: {slug: "chapter", name: "Repères", sort_order: 1},
  current_state: i % 3 === 0 ? "mastered" : i % 3 === 1 ? "fragile" : "learning",
  next_review_at: i === 0 ? progression.asOf : "2099-10-02T12:00:00Z", last_seen_at: progression.asOf,
  canonical_approved: true, available: true, mission_id: "technical-mission", active_session_id: null,
}))};
const knowledge = buildPlayerKnowledgeV1("player", facts);
progression.knowledge = {...progression.knowledge, ...knowledge.summary};
for (const domain of progression.domains) domain.knowledge = summarizeKnowledge(knowledge.nodes.filter((n) => n.domain.slug === domain.slug));
const domains = presentBrainDomains(progression, knowledge);
const render = (component: React.ReactElement) => renderToStaticMarkup(component);
const pages: Record<string, string> = {
  "/protected": render(React.createElement(HomeOverview, {progression})),
  "/protected/progression": render(React.createElement(ProgressionOverview, {progression})),
  "/protected/knowledge": render(React.createElement(KnowledgeOverview, {knowledge, filter: "all"})),
  "/protected/review": "<main><h1>Révision</h1></main>",
  "/protected/daily-challenge": "<main><h1>Challenge</h1></main>",
  "/protected/brain": render(React.createElement(BrainOverview, {domains})),
};
for (const filter of ["review", "fragile", "learning", "mastered", "all"] as const) {
  pages[`/protected/knowledge?filter=${filter}`] = render(React.createElement(KnowledgeOverview, {knowledge, filter}));
}
for (const domain of domains) pages[domain.href] = render(React.createElement(BrainDomainOverview, {
  domain, themes: presentBrainThemes(knowledge, domain.slug),
}));
for (const [path, html] of Object.entries(pages)) {
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1, path);
  assert.doesNotMatch(html, /technical-|12345678-1234|mastery|confidence|Supabase|Next\.js|TODO|debug/i);
  for (const [, href] of html.matchAll(/href="([^"]*)"/g)) {
    assert.ok(pages[href] || href.startsWith("/protected/knowledge/train/") || href === "/protected/league", `${path}: unresolved destination ${href}`);
  }
}
const home = pages["/protected"];
assert.equal((home.match(/<button/g) ?? []).length, 1);
assert.equal((home.match(/href="\/protected\/review"/g) ?? []).length, 1, "Home review CTA appears once when knowledge needs attention");
const order = ["Ta mission du jour", "Score de culture", "Niveau ", "Mes domaines", "Ce qui mérite ton attention"];
for (let i = 1; i < order.length; i++) assert.ok(home.indexOf(order[i - 1]) < home.indexOf(order[i]));
assert.ok(existsSync(new URL("app/protected/knowledge/train/[...nodePath]/page.tsx", root)));
const css = readFileSync(new URL("app/globals.css", root), "utf8");
assert.match(css, /\.progression-link:focus-visible/);
assert.match(css, /min-h-11/);
for (const dir of ["app/protected", "components/home", "components/progression", "components/knowledge", "components/brain", "lib/progression"]) {
  for (const name of readdirSync(new URL(dir + "/", root), {recursive: true})) {
    if (!/\.(tsx?|css)$/.test(String(name))) continue;
    const source = readFileSync(new URL(`${dir}/${name}`, root), "utf8");
    assert.doesNotMatch(source, /console\.(log|debug)\s*\(|\bTODO\b|starter|Deploy to Vercel/);
  }
}
assert.doesNotMatch(readFileSync(new URL("lib/progression/player-knowledge-v1.ts", root), "utf8"), /"use client"|\.from\(/);
console.log("✅ 21F: all Step 21 rendered destinations, one Home primary action/order, safe HTML, headings, focus/touch contracts, debug/starter audit");

// Optional standalone real-component previews, outside the repository; no production route.
if (process.argv.includes("--write-preview")) {
  const {globSync} = await import("node:fs");
  const styles = globSync(".next/static/**/*.css").map((path) => readFileSync(path, "utf8")).join("\n").replace(/url\(([^)]+)\)/g, (match, raw: string) => {
    const name = raw.replace(/["']/g, "").split("/").at(-1)!;
    if (!name.endsWith(".woff2")) return match;
    const files = globSync(`.next/static/**/${name}`);
    return files.length ? `url(data:font/woff2;base64,${readFileSync(files[0]).toString("base64")})` : match;
  });
  assert.ok(styles.length > 0, "Build first for real production CSS");
  mkdirSync("/tmp/cpg-step21-preview", {recursive: true});
  const previews: Record<string, string> = {};
  let i = 0;
  for (const [path, html] of Object.entries(pages)) {
    const file = `/tmp/cpg-step21-preview/${i++}.html`;
    writeFileSync(file, `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${styles}</style></head><body style="font-family:'Plus Jakarta Sans','Plus Jakarta Sans Fallback',sans-serif">${html}</body></html>`);
    previews[path] = file;
  }
  writeFileSync("/tmp/cpg-step21-preview/routes.json", JSON.stringify(previews, null, 2));
  console.log("Real-component previews: /tmp/cpg-step21-preview/routes.json");
}
