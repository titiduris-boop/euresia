import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

// Reuse the real Home runtime, fixtures and server guards (all transports mocked).
await import("./test-home-v1.mts");
const { HomeOverview } = await import("../components/home/home-overview.tsx");
const { EuresiaBrand } = await import("../components/brand/euresia-brand.tsx");
const { DomainIconV1, DOMAIN_ICONS_V1 } = await import("../components/design/domain-icon-v1.tsx");
const read = (path: string) => readFileSync(path, "utf8");
const example = JSON.parse(read("docs/player-progression-v1.example.json"));
const expected = {history: "/brand/pictos/history.webp", geography: "/brand/pictos/geography.webp", science: "/brand/pictos/science.webp", "arts-culture": "/brand/pictos/arts-culture.webp", economics: "/brand/pictos/economy.webp", "politics-institutions": "/brand/pictos/politics-institutions.webp", sport: "/brand/pictos/sport.webp"};
assert.deepEqual(DOMAIN_ICONS_V1, expected);
for (const slug of Object.keys(expected)) {
  const html = renderToStaticMarkup(React.createElement(DomainIconV1, { slug }));
  assert.match(html, /aria-hidden="true"/);
  assert.ok(html.includes(`var(--domain-${slug})`));
  assert.match(html, /<img/);
  assert.ok(html.includes(encodeURIComponent(expected[slug as keyof typeof expected])));
}
assert.doesNotMatch(read("components/design/domain-icon-v1.tsx"), /#[0-9a-f]{3,8}\b/i);
for (const active of [false, true]) {
  const html = renderToStaticMarkup(React.createElement(HomeOverview, { progression: example, hasActiveSession: active }));
  assert.match(html, /<img(?=[^>]*class="[^"]*home-brand)(?=[^>]*loading="eager")(?=[^>]*sizes="\(min-width: 1024px\) 1px, 124px")(?=[^>]*width="800")(?=[^>]*height="910")[^>]*>/);
  assert.equal((html.match(/home-domain-card/g) ?? []).length, 7);
  assert.equal((html.match(/home-domain-icon/g) ?? []).length, 7);
  assert.equal((html.match(/<button/g) ?? []).length, 1);
  assert.equal((html.match(/bg-primary/g) ?? []).length, 2, "Express and targeted review are the two primary actions");
  assert.match(html, /href="\/protected\/review"[^>]*>Réviser maintenant/);
  assert.match(html, /home-session-card/);
  const mission = html.slice(html.indexOf('<section aria-label="Ta session Express"'), html.indexOf('</section>', html.indexOf('<section aria-label="Ta session Express"')));
  assert.match(mission, /lg:grid-cols-\[minmax\(0,1fr\)_200px\]/);
  assert.match(mission, /home-session-action[^"<>]*lg:col-start-2[^"<>]*lg:row-span-2/);
  assert.equal(mission.includes(">En cours<"), active);
  assert.equal(mission.includes("Tu as déjà commencé."), active);
  assert.doesNotMatch(mission, /\bXP\b|questions|difficulté|\d+ minutes/);
  assert.match(mission, /h-11 min-h-11 w-full/);
  assert.ok(html.includes(active ? "Reprendre" : ">Commencer<"));
  for (const value of ["Score de culture", " XP", "jours de suite"]) assert.ok(html.includes(value), value);
  for (const route of ["progression", "brain", "knowledge", "league"]) assert.equal((html.match(new RegExp(`href="/protected/${route}"`, "g")) ?? []).length, 1);
  assert.doesNotMatch(html, /mastery|confidence|<image|<canvas/i);
  const order = ["Ta session Express", "Score de culture", "Niveau ", "Mes domaines", "Voir mon cerveau", "Ce qui mérite ton attention"].map(text => html.indexOf(text));
  assert.ok(order.every((position, i) => position >= 0 && (i === 0 || position > order[i - 1])));
}
for (const variant of ["wordmark", "emblem", "compact"] as const) {
  const html = renderToStaticMarkup(React.createElement(EuresiaBrand, { variant }));
  assert.match(html, /loading="lazy"/);
  assert.doesNotMatch(html, /loading="eager"|fetchPriority="high"|rel="preload"/);
}
const homePaths = ["components/home/home-overview.tsx", "components/home/domain-grid.tsx", "components/home/knowledge-rating-card.tsx", "components/home/knowledge-attention-card.tsx", "components/home/player-progress-card.tsx", "components/design/domain-icon-v1.tsx"];
for (const path of homePaths) {
  const source = read(path);
  assert.doesNotMatch(source, /fetch\s*\(|use client|dangerouslySetInnerHTML|window\.innerWidth|https?:\/\/|<img|<canvas/);
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningElement(node) && node.tagName.getText(file) === "Link") {
      const classes = node.attributes.properties.find(p => ts.isJsxAttribute(p) && p.name.getText(file) === "className");
      assert.ok(classes?.getText(file).includes("progression-link") || classes?.getText(file).includes("min-h-11"), `44px links: ${path}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
}
assert.doesNotMatch(read("components/home/domain-grid.tsx") + read("components/design/domain-icon-v1.tsx"), /\p{Extended_Pictographic}/u);
const css = read("app/globals.css");
assert.match(css, /\.progression-link\s*\{[^}]*min-h-11/);
assert.match(css, /\.home-domain-icon\s*\{[^}]*var\(--domain-color\) 14%/);
assert.match(read("components/home/domain-grid.tsx"), /grid-cols-2.*lg:grid-cols-4/);
// Product density remains scoped to Home and the explicitly requested navigation.
assert.match(read("components/home/home-overview.tsx"), /max-w-\[1240px\].*space-y-4 px-4/);
assert.match(read("components/home/home-overview.tsx"), /text-\[30px\].*lg:text-\[36px\]/);
assert.match(css, /min-height: 120px/);
assert.match(css, /width: 18px/);
assert.match(read("app/protected/layout.tsx"), /pb-\[calc\(64px\+env\(safe-area-inset-bottom\)\)\]/);
assert.doesNotMatch(read("components/express-session-launcher.tsx") + read("components/home/knowledge-rating-card.tsx"), /mt-auto|justify-between/);
const launcher = read("components/express-session-launcher.tsx");
assert.match(launcher, /h-11 min-h-11 w-full/);
assert.match(launcher, /ProductIcon name="mission"/);
assert.equal((launcher.match(/await fetch\(/g) ?? []).length, 2);
// The action function must stay byte-identical to the frozen base.
const base = execFileSync("git", ["show", "HEAD:components/express-session-launcher.tsx"], { encoding: "utf8" });
const action = (s: string) => s.slice(s.indexOf("  async function startSession()"), s.indexOf("\n  return ("));
// Existing creation request and same-tick click lock are unchanged. /next now
// resolves the authoritative slot from the click rather than a hydrated page.
assert.equal(action(launcher), action(base), "RC1 retains the shipped direct launcher action");
assert.match(launcher, /await fetch\("\/api\/sessions\/express-v1\/next"/);
// Layout and business presenters remain frozen; Home orchestration is covered by its runtime test.
for (const path of ["app/layout.tsx", "lib/progression/player-progression-model-v1.ts"]) assert.equal(read(path), execFileSync("git", ["show", `HEAD:${path}`], {encoding:"utf8"}).replace("Estimation initiale", "Première estimation").replace('fragile: "Fragile"', 'fragile: "À consolider"'), path);
assert.match(css, /--primary-gradient:/);
assert.match(css, /prefers-reduced-motion/);
assert.match(read("app/protected/layout.tsx"), /lg:pl-\[232px\]/);
assert.match(read("components/product-navigation-v1.tsx"), /lg:w-\[232px\].*lg:flex-col/);
assert.match(read("components/home/home-overview.tsx"), /EuresiaBrand variant="wordmark"/);
assert.match(read("components/home/home-quick-stats.tsx"), /grid-cols-3/);
console.log("PASS Home design: branded domain mappings, real KR/XP/streak, routes, one primary CTA and unchanged creation request and authoritative direct next navigation");

// Formatting changed; the history compatibility, score and domain appearance rules stay exact.
const presenterPath = "lib/progression/home-presentation-v1.ts";
const functions = (source: string) => {
  const ast = ts.createSourceFile(presenterPath, source, ts.ScriptTarget.Latest, true);
  return new Map(ast.statements.filter(ts.isFunctionDeclaration).map(node => [node.name?.text, node.getText(ast)]));
};
const previousFunctions = functions(execFileSync("git", ["show", `HEAD:${presenterPath}`], { encoding: "utf8" }));
for (const name of ["getHomeRatingDeltas", "presentHomeRating", "getHomeDomainAppearance"]) assert.equal(functions(read(presenterPath)).get(name), previousFunctions.get(name));

const { DomainGrid } = await import("../components/home/domain-grid.tsx");
const domainExample = JSON.parse(read("docs/player-progression-v1.example.json"));
const domainLinks = renderToStaticMarkup(React.createElement(DomainGrid, {domains:domainExample.domains}));
assert.equal((domainLinks.match(/<a /g) ?? []).length, 7);
for (const domain of domainExample.domains) assert.ok(domainLinks.includes(`href="/protected/brain/${domain.slug}"`));
assert.match(domainLinks, /focus-visible:outline/);
assert.doesNotMatch(domainLinks, /<button/);
