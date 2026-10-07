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
assert.deepEqual(PRODUCT_DESTINATIONS_V1.map(({ href, label }) => [href, label]), [
  ["/protected", "Accueil"], ["/protected/brain", "Mon cerveau"], ["/protected/knowledge", "Mes connaissances"],
  ["/protected/progression", "Progression"], ["/protected/league", "Ligue"], ["/protected/social", "Social"],
]);
const mobileNavigation = renderToStaticMarkup(React.createElement(ProductNavigationLinksV1, { pathname: "/protected" }));
assert.match(mobileNavigation, /grid-cols-5/);
for (const label of ["Accueil", "Cerveau", "Savoirs", "Progression", "Plus", "Mon cerveau", "Mes connaissances", "Ligue", "Social"]) assert.ok(mobileNavigation.includes(label), `Navigation label present: ${label}`);
assert.match(mobileNavigation, /text-center[^\"]*whitespace-nowrap/);
assert.match(mobileNavigation, /h-full[^\"]*w-full/);
assert.equal((mobileNavigation.match(/aria-current="page"/g) ?? []).length, 1);
for (const { href } of PRODUCT_DESTINATIONS_V1) {
  for (const pathname of [href, ...(href === "/protected" ? [] : [href === "/protected/social" ? "/protected/duels/detail" : `${href}/detail`])]) {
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
    assert.ok(html.includes(row.displayName)); assert.ok(html.includes(`${row.leaguePoints} pts`));
  }
  assert.equal(html.includes("Tu es"), size >= 3 && playerRank > 3);
  assert.doesNotMatch(html, /<details[^>]*\bopen/);
}
for (const path of ["brain/brain-overview", "knowledge/knowledge-overview", "progression/progression-overview", "league/weekly-league-overview"]) assert.doesNotMatch(readFileSync(`components/${path}.tsx`, "utf8"), /Retour à l/);
const source = readFileSync("components/progression/global-rating-history.tsx", "utf8");
assert.match(source, /<details className="rating-history-plot/);
assert.match(source, /RatingHistoryChart points=\{history.points\}/);
assert.doesNotMatch(source, /use client|\bopen[= >]/);
console.log("PASS App Shell V3: seven active desktop destinations, five mobile items and nested URLs, podium 1/2/3/10, every participant once, current player in/out of podium, exact data and native disclosures");

const homeSources = [
  "components/home/home-overview.tsx", "components/express-session-launcher.tsx", "components/home/home-quick-stats.tsx",
  "components/daily-challenge/daily-challenge-card-v1.tsx", "components/home/domain-grid.tsx", "components/home/knowledge-attention-card.tsx",
].map(path => readFileSync(path, "utf8")).join("\n");
assert.match(homeSources, /hidden[^\"]*lg:block|hidden[^\"]*lg:inline/);
assert.match(homeSources, /lg:hidden/);
console.log("PASS mobile home: responsive classes preserve secondary copy for desktop and compact mobile summaries");

const { SidebarPlayerSummaryViewV1 } = await import("../components/navigation/sidebar-player-summary-v1.tsx");
for (const [rank, label] of [[1, "1er en ligue"], [2, "2e en ligue"], [4, "4e en ligue"], [null, "Non classé"]] as const) {
  const html = renderToStaticMarkup(React.createElement(SidebarPlayerSummaryViewV1, { username: "TitouanP1313", level: 17, rank }));
  assert.match(html, /TitouanP1313/); assert.ok(html.includes(`Niveau 17 · ${label}`));
  assert.doesNotMatch(html, /@|email|userId|#[0-9]|XP|Score de culture/);
}
const neutral = renderToStaticMarkup(React.createElement(SidebarPlayerSummaryViewV1, { username: null, level: 1, rank: null }));
assert.match(neutral, />Profil</); assert.match(neutral, /Non classé/);
const summary = React.createElement(SidebarPlayerSummaryViewV1, { username: "TitouanP1313", level: 1, rank: 4 });
const shell = renderToStaticMarkup(React.createElement(ProductNavigationLinksV1, {}, summary));
assert.equal((shell.match(/href=/g) ?? []).length, 8, "Logo, six destinations principales et profil secondaire");
assert.match(shell, /sidebar-player-slot hidden lg:mt-auto lg:block/);
assert.ok(shell.indexOf("sidebar-player-summary") > shell.indexOf('href="/protected/league"'));
const layout = readFileSync("app/protected/layout.tsx", "utf8");
assert.match(layout, /<Suspense fallback=\{<SidebarPlayerSummarySkeletonV1 \/>\}><SidebarPlayerSummaryV1 \/><\/Suspense>/);
const summarySource = readFileSync("components/navigation/sidebar-player-summary-v1.tsx", "utf8");
assert.doesNotMatch(summarySource, /use client|fetch\(|email|setInterval|useEffect/);
assert.match(summarySource, /progression\.value\.xp\.playerProgress\.level/);
assert.match(summarySource, /standings\.find\(row => row\.isCurrentUser\)/);
console.log("PASS sidebar: public username, canonical level, French rank, unranked/null username, desktop-only bottom slot, seven desktop destinations and independent Suspense");

const missionNav = renderToStaticMarkup(React.createElement(ProductNavigationLinksV1, {pathname:"/missions/example",mode:"desktop-only"}, summary));
assert.match(missionNav, /data-mode="desktop-only"/);
assert.match(missionNav, /product-navigation-v1 hidden/);
assert.match(missionNav, /lg:flex/);
assert.doesNotMatch(missionNav, /aria-current/);
assert.equal((missionNav.match(/href=/g) ?? []).length, 8);
const navCss = readFileSync("app/globals.css", "utf8");
assert.match(navCss, /product-navigation-item:hover/);
assert.match(navCss, /product-navigation-item\[aria-current="page"\]:hover/);
assert.match(missionNav, /focus-visible:outline/);
