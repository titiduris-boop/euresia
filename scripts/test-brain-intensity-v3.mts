import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

await import("./player-progression-test-runtime.mts");
const { brainRatingIntensity } = await import("../lib/brand/brain-intensity-v3.ts");
const { presentBrainDomains } = await import("../lib/progression/brain-presentation-v1.ts");
const { BrainVisualV2 } = await import("../components/brain/brain-visual-v2.tsx");
const scores = [null, 0, 100, 200, 300, 400, 500, 600, 700, 800, 870, 900, 1000, 1200, -100];
const values = scores.map(brainRatingIntensity);
assert.ok(values.every(value => Number.isFinite(value) && value >= 0 && value <= 1));
assert.equal(values[0], 0.05);
assert.equal(values[1], 0.05);
assert.equal(brainRatingIntensity(300), 0.12);
assert.equal(brainRatingIntensity(500), 0.225);
assert.equal(brainRatingIntensity(700), 0.325);
assert.equal(brainRatingIntensity(900), 0.45);
assert.equal(brainRatingIntensity(1000), 0.5);
assert.ok(brainRatingIntensity(900) - brainRatingIntensity(300) > 0.3);
assert.ok(brainRatingIntensity(870) > brainRatingIntensity(400));
assert.ok(brainRatingIntensity(400) > brainRatingIntensity(300));
assert.equal(brainRatingIntensity(1200), 0.5);
assert.equal(brainRatingIntensity(-100), 0.05);

const example = JSON.parse(readFileSync("docs/player-progression-v1.example.json", "utf8"));
example.domains[0].rating = 870.42;
assert.equal(presentBrainDomains(example, { nodes: [] } as never)[0].ratingValue, 870.42);
example.domains[0].rating = null;
assert.equal(presentBrainDomains(example, { nodes: [] } as never)[0].ratingValue, null);

const ratings = ["history", "geography", "economics", "science", "arts-culture", "politics-institutions", "sport"]
  .map((slug, index) => ({ slug, rating: [870, 510, 230, 720, 180, 430, null][index] }));
const global = renderToStaticMarkup(React.createElement(BrainVisualV2, { activeSlug: null, ratings }));
assert.equal((global.match(/data-domain=/g) ?? []).length, 7);
assert.match(global, /brain-base\.webp/);
assert.match(global, /brain-layer-history\.webp/);
assert.match(global, /brain-layer-sport\.webp/);
assert.match(global, /aria-hidden="true"/);
assert.match(global, /class="[^"]*brain-base-v3[^"]*"[^>]*style="[^"]*opacity:0\.85/);
assert.ok(global.includes(`--brain-opacity:${brainRatingIntensity(870)}`));
assert.match(global, /--brain-opacity:0\.05/);

const sportRatings = ratings.map(entry => entry.slug === "sport" ? { ...entry, rating: 230 } : entry);
const focused = renderToStaticMarkup(React.createElement(BrainVisualV2, { activeSlug: "sport", ratings: sportRatings }));
const activeSport = focused.match(/data-domain="sport"[^>]*style="[^"]*--brain-opacity:([^;]+)/)?.[1];
assert.equal(Number(activeSport), Math.max(0.42, brainRatingIntensity(230) * 1.35),
  "A temporary spotlight must light even a low-rated domain");
assert.match(focused, /brain-base-v3[^>]*style="[^"]*opacity:0\.58/);
const inactiveHistory = focused.match(/data-domain="history"[^>]*--brain-opacity:([^;]+)/)?.[1];
assert.ok(inactiveHistory);
assert.equal(Number(inactiveHistory), brainRatingIntensity(870) * 0.08);
assert.ok(Number(inactiveHistory) > 0);
assert.notEqual(Number(inactiveHistory), 1);
assert.ok(focused.includes(`--brain-saturation:${1 + brainRatingIntensity(230) * 0.65}`));
assert.ok(focused.includes(`--brain-brightness:${1 + brainRatingIntensity(230) * 0.4}`));
assert.equal((focused.match(/data-domain=/g) ?? []).length, 7);

const homeFallback = renderToStaticMarkup(React.createElement(BrainVisualV2, { activeSlug: null }));
assert.match(homeFallback, /brain-global\.webp/);
assert.doesNotMatch(homeFallback, /brain-layer-/);
assert.equal(brainRatingIntensity(230), 0.08 + (0.12 - 0.08) * (30 / 100), "absolute score remains independent of a player's maximum");
for (const file of ["brain-base.webp", ...ratings.map(({ slug }) => `brain-layer-${slug}.webp`)]) {
  assert.equal(statSync(`public/brand/brain/layers/${file}`).size > 0, true);
}
const css = readFileSync("app/globals.css", "utf8");
assert.match(css, /prefers-reduced-motion: reduce/);
assert.match(css, /brain-visual-v3 \.brain-layer-v3/);
assert.match(readFileSync("components/brain/brain-explorer-v2.tsx", "utf8"), /hoveredSlug \?\? keyboardSlug/);
const focusedUnknown = renderToStaticMarkup(React.createElement(BrainVisualV2, { activeSlug: "sport", ratings }));
const unknownOpacity = focusedUnknown.match(/data-domain="sport"[^>]*--brain-opacity:([^;]+)/)?.[1];
assert.ok(Number(unknownOpacity) >= 0.42, "Focus must reveal a domain with no score");
assert.ok(global.includes("--brain-opacity:0.05"), "Ordinary intensity remains untouched outside focus");
console.log("Brain intensity V3: enhancement-only opacity, visible base, absolute scale, seven layers, focused attenuation and Home fallback PASS");
