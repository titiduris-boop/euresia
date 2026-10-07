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
assert.equal(values[0], 0.04);
assert.equal(values[1], 0.04);
assert.ok(brainRatingIntensity(300) < 0.25);
assert.ok(brainRatingIntensity(400) < 0.35);
assert.ok(brainRatingIntensity(700) > 0.55);
assert.ok(brainRatingIntensity(870) > 0.80);
assert.ok(brainRatingIntensity(870) > brainRatingIntensity(400));
assert.ok(brainRatingIntensity(400) > brainRatingIntensity(300));
assert.equal(brainRatingIntensity(1200), 1);
assert.equal(brainRatingIntensity(-100), 0.04);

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
assert.ok(global.includes(`--brain-opacity:${brainRatingIntensity(870)}`));
assert.match(global, /--brain-opacity:0\.04/);

const sportRatings = ratings.map(entry => entry.slug === "sport" ? { ...entry, rating: 230 } : entry);
const focused = renderToStaticMarkup(React.createElement(BrainVisualV2, { activeSlug: "sport", ratings: sportRatings }));
const activeSport = focused.match(/data-domain="sport"[^>]*style="[^"]*--brain-opacity:([^;]+)/)?.[1];
assert.equal(Number(activeSport), brainRatingIntensity(230));
const inactiveHistory = focused.match(/data-domain="history"[^>]*--brain-opacity:([^;]+)/)?.[1];
assert.ok(inactiveHistory);
assert.ok(Number(inactiveHistory) < brainRatingIntensity(870));
assert.ok(Number(inactiveHistory) > 0);
assert.notEqual(Number(inactiveHistory), 1);
assert.equal((focused.match(/data-domain=/g) ?? []).length, 7);

const homeFallback = renderToStaticMarkup(React.createElement(BrainVisualV2, { activeSlug: null }));
assert.match(homeFallback, /brain-global\.webp/);
assert.doesNotMatch(homeFallback, /brain-layer-/);
assert.equal(brainRatingIntensity(230), 0.04 + 0.96 * Math.pow(0.23, 1.45), "absolute score remains independent of a player's maximum");
for (const file of ["brain-base.webp", ...ratings.map(({ slug }) => `brain-layer-${slug}.webp`)]) {
  assert.equal(statSync(`public/brand/brain/layers/${file}`).size > 0, true);
}
const css = readFileSync("app/globals.css", "utf8");
assert.match(css, /prefers-reduced-motion: reduce/);
assert.match(css, /brain-visual-v3 \.brain-layer-v3/);
assert.match(readFileSync("components/brain/brain-explorer-v2.tsx", "utf8"), /preview \?\? selected/);
console.log("Brain intensity V3: absolute scale, presentation ratings, seven layers, focused attenuation, null floor and Home fallback PASS");
