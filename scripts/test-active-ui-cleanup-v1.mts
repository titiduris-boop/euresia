import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { PlayerProgressionV1 } from "../lib/progression/player-progression-model-v1.ts";

// Reuse the project's existing isolated Next.js/Supabase renderer stubs.
// No database calls or changes to production data.
await import("./player-progression-test-runtime.mts");

const { buildPlayerKnowledgeV1 } = await import("../lib/progression/player-knowledge-model-v1.ts");
const { presentBrainDomains } = await import("../lib/progression/brain-presentation-v1.ts");
const { BrainExplorerViewV2 } = await import("../components/brain/brain-explorer-v2.tsx");
const { BrainDomainOverview } = await import("../components/brain/brain-domain-overview.tsx");
const { HomeOverview } = await import("../components/home/home-overview.tsx");

const model = JSON.parse(readFileSync("docs/player-progression-v1.example.json", "utf8")) as PlayerProgressionV1;
const knowledge = buildPlayerKnowledgeV1("player", {
  user_id: "player",
  as_of: model.asOf,
  nodes: [],
});
const domains = presentBrainDomains(model, knowledge);
assert.equal(domains.length, 7, "Seven canonical Brain domains");
const renderExplorer = (selected: string | null, preview: string | null) =>
  renderToStaticMarkup(React.createElement(BrainExplorerViewV2, {
    domains, selected, preview, onSelect: () => {}, onPreview: () => {},
  }));

const brain = renderExplorer(null, null);
assert.equal((brain.match(/class="brain-control-v2/g) ?? []).length, 7);
assert.match(brain, /brain-base\.webp/);
assert.match(brain, /aria-pressed="false"/);
assert.match(brain, /Choisis un domaine/);
assert.doesNotMatch(brain, /href="\/protected\//);
for (const domain of domains) {
  assert.match(domain.href, /^\/jeu\/cerveau\//);
  assert.ok(brain.includes('data-domain="' + domain.slug + '"'), "Domain control present: " + domain.slug);
}

const selectedBrain = renderExplorer("history", null);
assert.match(selectedBrain, /aria-pressed="true"/);
assert.match(selectedBrain, /href="\/jeu\/cerveau\/history"/);
assert.match(selectedBrain, /aria-modal="true"/);
assert.match(selectedBrain, /brain-layer-history\.webp/);

const detail = renderToStaticMarkup(React.createElement(BrainDomainOverview, {domain: domains[0], themes: []}));
assert.match(detail, /href="\/jeu\/cerveau"/);
assert.match(detail, /href="\/jeu\/savoirs"/);
assert.match(detail, /Thèmes rencontrés/);
assert.doesNotMatch(detail, /href="\/protected\//);

const home = renderToStaticMarkup(React.createElement(HomeOverview, {progression: model}));
for (const label of ["Fais monter ton niveau.", "Ta session Express", "Score de culture", "Mon cerveau"]) {
  assert.ok(home.includes(label), "Home missing: " + label);
}
for (const route of ["/jeu/progression", "/jeu/cerveau", "/jeu/defi-du-jour", "/jeu/ligue"]) {
  assert.ok(home.includes('href="' + route + '"'), "Canonical Home route missing: " + route);
}
assert.equal((home.match(/home-domain-card/g) ?? []).length, 7);
assert.match(home, /href="\//, "Return to public landing remains available");
assert.doesNotMatch(home, /href="\/protected\//);
assert.match(home, /Disponible/);

const obsolete = [
  "components/brain/brain-domain-modules.tsx",
  "components/brain/brain-visual-v1.tsx",
  "components/home/knowledge-rating-card.tsx",
];
const historicalTests = [
  "scripts/test-brain-v1.mts",
  "scripts/test-brain-design-v1.mts",
  "scripts/test-home-design-v1.mts",
  "scripts/test-product-design-v1.mts",
];
for (const filename of obsolete) {
  assert.equal(existsSync(filename), false, "Legacy UI file not removed: " + filename);
  for (const testFile of historicalTests) {
    assert.equal(readFileSync(testFile, "utf8").includes(filename), false,
      "Old test still reads deleted UI file: " + testFile);
  }
}
console.log("PASS: live Brain/Home SSR, seven domains, canonical URLs, accessibility and safe legacy UI removal");
