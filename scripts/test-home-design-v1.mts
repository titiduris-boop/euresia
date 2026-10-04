import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

// Reuse the real Home runtime, fixtures and server guards (all transports mocked).
await import("./test-home-v1.mts");
const { HomeOverview } = await import("../components/home/home-overview.tsx");
const { DomainIconV1, DOMAIN_ICONS_V1 } = await import("../components/design/domain-icon-v1.tsx");
const { ScrollText, Globe2, FlaskConical, Palette, ChartNoAxesColumnIncreasing, Landmark, Trophy } = await import("lucide-react");
const read = (path: string) => readFileSync(path, "utf8");
const example = JSON.parse(read("docs/player-progression-v1.example.json"));
const expected = { history: ScrollText, geography: Globe2, science: FlaskConical, "arts-culture": Palette, economics: ChartNoAxesColumnIncreasing, "politics-institutions": Landmark, sport: Trophy };
assert.deepEqual(DOMAIN_ICONS_V1, expected);
for (const slug of Object.keys(expected)) {
  const html = renderToStaticMarkup(React.createElement(DomainIconV1, { slug }));
  assert.match(html, /aria-hidden="true"/);
  assert.ok(html.includes(`var(--domain-${slug})`));
  assert.match(html, /width="20"/);
}
assert.doesNotMatch(read("components/design/domain-icon-v1.tsx"), /#[0-9a-f]{3,8}\b/i);
for (const active of [false, true]) {
  const html = renderToStaticMarkup(React.createElement(HomeOverview, { progression: example, hasActiveSession: active }));
  assert.equal((html.match(/home-domain-card/g) ?? []).length, 7);
  assert.equal((html.match(/home-domain-icon/g) ?? []).length, 7);
  assert.equal((html.match(/<button/g) ?? []).length, 1);
  assert.equal((html.match(/bg-primary/g) ?? []).length, 1, "Only session is primary");
  assert.match(html, /home-session-card/);
  assert.ok(html.includes(active ? "Reprendre ma session" : ">Jouer<"));
  for (const value of ["Knowledge Rating", " XP", "jours de suite"]) assert.ok(html.includes(value), value);
  for (const route of ["progression", "brain", "knowledge", "league"]) assert.equal((html.match(new RegExp(`href="/protected/${route}"`, "g")) ?? []).length, 1);
  assert.doesNotMatch(html, /mastery|confidence|<img|<image|<canvas/i);
  const order = ["Ta session du jour", "Knowledge Rating", "Mes domaines", "Voir mon cerveau", "Ce qui mérite ton attention", "Ta régularité fait la différence"].map(text => html.indexOf(text));
  assert.ok(order.every((position, i) => position >= 0 && (i === 0 || position > order[i - 1])));
}
const homePaths = ["components/home/home-overview.tsx", "components/home/domain-grid.tsx", "components/home/knowledge-rating-card.tsx", "components/home/knowledge-attention-card.tsx", "components/home/player-progress-card.tsx", "components/design/domain-icon-v1.tsx"];
for (const path of homePaths) {
  const source = read(path);
  assert.doesNotMatch(source, /fetch\s*\(|use client|dangerouslySetInnerHTML|window\.innerWidth|https?:\/\/|<img|<Image|<canvas/);
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningElement(node) && node.tagName.getText(file) === "Link") {
      const classes = node.attributes.properties.find(p => ts.isJsxAttribute(p) && p.name.getText(file) === "className");
      assert.ok(classes?.getText(file).includes("progression-link"), `44px links: ${path}`);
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
assert.match(read("components/home/home-overview.tsx"), /max-w-\[1240px\].*space-y-5 px-4/);
assert.match(read("components/home/home-overview.tsx"), /text-\[30px\].*lg:text-\[44px\]/);
assert.match(css, /min-height: 120px/);
assert.match(css, /width: 18px/);
assert.match(read("app/protected/layout.tsx"), /pb-\[calc\(64px\+env\(safe-area-inset-bottom\)\)\]/);
assert.doesNotMatch(read("components/express-session-launcher.tsx") + read("components/home/knowledge-rating-card.tsx"), /mt-auto|justify-between/);
const launcher = read("components/express-session-launcher.tsx");
assert.match(launcher, /h-11 min-h-11 w-full/);
assert.match(launcher, /size-\[18px\]/);
assert.equal((launcher.match(/await fetch\(/g) ?? []).length, 1);
// The action function must stay byte-identical to the frozen base.
const base = execFileSync("git", ["show", "HEAD:components/express-session-launcher.tsx"], { encoding: "utf8" });
const action = (s: string) => s.slice(s.indexOf("  async function startSession()"), s.indexOf("\n  return ("));
assert.equal(action(launcher), action(base));
// Historical presentation checks permit only the centralized product name change.
const withoutBranding = (source: string) => source
  .replace(/^import \{ APP_NAME \} from "@\/lib\/config\/app-config";\n/gm, "")
  .replace(/title: APP_NAME/g, 'title: "Culture Point G"')
  .replace(/\{APP_NAME\}/g, "Culture Point G");
const frozenHomePaths = [...homePaths, "components/product-navigation-v1.tsx", "app/protected/layout.tsx", "components/express-session-launcher.tsx", "app/protected/page.tsx", "app/layout.tsx"];
for (const path of frozenHomePaths) {
  assert.equal(withoutBranding(read(path)), withoutBranding(execFileSync("git", ["show", `HEAD:${path}`], { encoding: "utf8" })), `Frozen 26B file except branding: ${path}`);
}
const frozenCss = execFileSync("git", ["show", "HEAD:app/globals.css"], { encoding: "utf8" });
assert.ok(css.startsWith(frozenCss), "Foundation/Home stylesheet retained byte-identically; only opt-in layers appended");
const extension = css.slice(frozenCss.length);
assert.doesNotMatch(extension, /(?:^|[}\n])\s*(?:\.home-[\w-]+|:root|\.dark|body|\*)\s*[{,]/, "No unscoped Home or Foundation overrides");
console.log("PASS Home design: seven Lucide mappings, tokens, session states, KR/XP/streak, four links, one primary CTA, safe presentation and unchanged action");
