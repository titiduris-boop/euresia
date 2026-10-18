import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";

// Reuse the real Home auth/onboarding guards and historical progression tests.
await import("./test-home-v1.mts");
const {HomeOverview}=await import("../components/home/home-overview.tsx");
const {DomainGrid}=await import("../components/home/domain-grid.tsx");
const {EuresiaBrand}=await import("../components/brand/euresia-brand.tsx");
const {DomainIconV1,DOMAIN_ICONS_V1}=await import("../components/design/domain-icon-v1.tsx");
const example=JSON.parse(readFileSync("docs/player-progression-v1.example.json","utf8"));
const expected={
 history:"/brand/pictos/history.webp",geography:"/brand/pictos/geography.webp",
 science:"/brand/pictos/science.webp","arts-culture":"/brand/pictos/arts-culture.webp",
 economics:"/brand/pictos/economy.webp","politics-institutions":"/brand/pictos/politics-institutions.webp",
 sport:"/brand/pictos/sport.webp",
};
assert.deepEqual(DOMAIN_ICONS_V1,expected);
for(const slug of Object.keys(expected)){
 const html=renderToStaticMarkup(React.createElement(DomainIconV1,{slug}));
 assert.match(html,/<img/);
 assert.match(html,/aria-hidden="true"/);
 assert.ok(html.includes(encodeURIComponent(expected[slug as keyof typeof expected])));
}
for(const active of [false,true]){
 const html=renderToStaticMarkup(React.createElement(HomeOverview,{progression:example,hasActiveSession:active}));
 assert.match(html,/Une nouvelle découverte/);
 assert.match(html,/Ta session Express/);
 assert.match(html,/Explore ton cerveau/);
 assert.match(html,/Reprends ton apprentissage/);
 assert.match(html,/Comment gagner une médaille/);
 assert.match(html,/home-primary-grid/);
 assert.match(html,/home-quick-stats grid grid-cols-2/);
 assert.match(html,/<img[^>]*loading="eager"[^>]*class="[^"]*home-brand[^"]*"[^>]*sizes="124px"/);
 assert.equal((html.match(/home-domain-card/g)??[]).length,7);
 assert.equal((html.match(/home-domain-icon/g)??[]).length,7);
 assert.equal((html.match(/<button/g)??[]).length,1);
 assert.equal((html.match(/<details/g)??[]).length,1);
 assert.match(html,/href="\/jeu\/cerveau"/);
 assert.match(html,/href="\/jeu\/savoirs"/);
 assert.match(html,/href="\/jeu\/defi-du-jour"/);
 assert.match(html,/href="\/jeu\/revisions"/);
 assert.doesNotMatch(html,/home-brain-teaser|Voir mon cerveau|href="\/jeu\/ligue"/);
 assert.equal(html.includes(">En cours<"),active);
 assert.ok(html.includes(active?"Reprendre":">Commencer<"));
 assert.doesNotMatch(html,/mastery|confidence|<canvas/i);
}
const completed=renderToStaticMarkup(React.createElement(HomeOverview,{
 progression:example,dailyChallenge:{status:"completed",score:850,medal:"Or"},
}));
assert.match(completed,/Médaille Or/);
assert.match(completed,/Comprendre les conditions des médailles/);
assert.match(completed,/Or : 7 bonnes réponses/);
assert.doesNotMatch(completed,/Comment gagner une médaille/);
const domainHtml=renderToStaticMarkup(React.createElement(DomainGrid,{domains:example.domains}));
for(const domain of example.domains){
 assert.ok(domainHtml.includes(`href="/jeu/cerveau/${domain.slug}"`),domain.slug);
}
assert.equal((domainHtml.match(/<a /g)??[]).length,8,"One overview link and seven direct domain links");
for(const variant of ["wordmark","emblem","compact"] as const){
 assert.match(renderToStaticMarkup(React.createElement(EuresiaBrand,{variant})),/loading="lazy"/);
}
const css=readFileSync("app/globals.css","utf8");
assert.match(css,/\.home-quick-stats \.quick-stat/);
assert.match(css,/\.progression-link\s*\{/);
assert.match(css,/prefers-reduced-motion/);
assert.match(readFileSync("components/home/home-quick-stats.tsx","utf8"),/grid-cols-2/);
assert.doesNotMatch(readFileSync("components/home/home-overview.tsx","utf8"),/fetch\(|dangerouslySetInnerHTML|<canvas|use client/);
const launcherSource=readFileSync("components/express-session-launcher.tsx","utf8");
const statsSource=readFileSync("components/home/home-quick-stats.tsx","utf8");
const podiumSource=readFileSync("components/daily-challenge/daily-challenge-leaderboard-v1-3.tsx","utf8");
const homeSource=readFileSync("components/home/home-overview.tsx","utf8");
assert.ok(launcherSource.includes("lg:min-h-[184px]"),"Express hero no longer fills the KPI column");
assert.doesNotMatch(launcherSource,/home-session-card[^"]*h-full/);
assert.ok(homeSource.includes("grid items-start gap-2.5 home-primary-grid"));
assert.ok(statsSource.includes("home-quick-stats grid grid-cols-2 gap-2.5 lg:auto-rows-min"));
assert.ok(podiumSource.includes("home-podium-content min-w-0 space-y-3"));
assert.ok(css.includes('.daily-leaderboard-podium[data-premium="true"] { max-width: 640px;'));
assert.ok(css.includes('.daily-leaderboard-podium[data-premium="true"] [data-seat="1"] { min-height: 164px;'));
console.log("PASS Home UX density: Session Express and yesterday podium compact without changing game logic");
console.log("PASS Home Design UX V1.1: compact KPI hierarchy, real missions, seven domain routes, medal education, a11y and preserved gameplay");
