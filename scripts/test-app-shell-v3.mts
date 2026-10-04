import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import "./player-progression-test-runtime.mts";
registerHooks({ resolve(specifier, context, next) {
  if (specifier === "next/navigation") return { url: "data:text/javascript,export const usePathname=()=>'/protected';", shortCircuit: true };
  return next(specifier, context);
} });
const { ProductNavigationLinksV1, PRODUCT_DESTINATIONS_V1 } = await import("../components/product-navigation-v1.tsx");
for (const { href } of PRODUCT_DESTINATIONS_V1) {
  for (const pathname of [href, ...(href === "/protected" ? [] : [`${href}/detail`])]) {
    const html = renderToStaticMarkup(React.createElement(ProductNavigationLinksV1, { pathname }));
    assert.equal((html.match(/aria-current="page"/g) ?? []).length, 1);
    assert.match(html, new RegExp(`<a(?=[^>]*href="${href}")(?=[^>]*aria-current="page")[^>]*>`));
    assert.match(html, /lg:flex-col/); assert.match(html, /safe-area-inset-bottom/);
    assert.match(html, /euresia-logo.webp/);
  }
}
const { WeeklyLeagueOverview } = await import("../components/league/weekly-league-overview.tsx");
for (const size of [1, 2, 3, 10]) for (const playerRank of [1, Math.min(3, size), size]) {
  const standings = Array.from({ length: size }, (_, i) => ({ rank: i + 1, displayName: `Participant ${i + 1}`, leaguePoints: 100 - i * 5, isCurrentUser: i + 1 === playerRank, zone: "maintien" as const }));
  const league = { startsAt: "2026-09-28T00:00Z", endsAt: "2026-10-05T00:00Z", tierLevel: 1, participants: size, standings };
  const before = structuredClone(league);
  const html = renderToStaticMarkup(React.createElement(WeeklyLeagueOverview, { league }));
  assert.deepEqual(league, before);
  assert.equal((html.match(/aria-current="true"/g) ?? []).length, 1);
  assert.equal((html.match(/>Toi</g) ?? []).length, 1);
  for (const row of standings) {
    assert.equal((html.match(new RegExp(`data-rank="${row.rank}"`, "g")) ?? []).length, 1);
    assert.ok(html.includes(row.displayName)); assert.ok(html.includes(`${row.leaguePoints} LP`));
  }
  assert.equal(html.includes("Ta position"), size >= 3 && playerRank > 3);
  assert.doesNotMatch(html, /<details[^>]*\bopen/);
}
for (const path of ["brain/brain-overview", "knowledge/knowledge-overview", "progression/progression-overview", "league/weekly-league-overview"]) assert.doesNotMatch(readFileSync(`components/${path}.tsx`, "utf8"), /Retour à l/);
const source = readFileSync("components/progression/global-rating-history.tsx", "utf8");
assert.match(source, /<details className="rating-history-plot/);
assert.match(source, /RatingHistoryChart points=\{history.points\}/);
assert.doesNotMatch(source, /use client|\bopen[= >]/);
console.log("PASS App Shell V3: five active destinations and nested URLs, podium 1/2/3/10, every participant once, current player in/out of podium, exact data and native disclosures");
