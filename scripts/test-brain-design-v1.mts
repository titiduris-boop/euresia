import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
await import("./test-brain-v1.mts");
const {BrainVisualV2}=await import("../components/brain/brain-visual-v2.tsx");
const {BRAIN_ASSETS_V1,brainAssetV1}=await import("../lib/brand/brain-assets-v1.ts");
const {BrainOverview}=await import("../components/brain/brain-overview.tsx");
const {BrainDomainOverview}=await import("../components/brain/brain-domain-overview.tsx");
const {presentBrainDomains}=await import("../lib/progression/brain-presentation-v1.ts");
const example=JSON.parse(readFileSync("docs/player-progression-v1.example.json","utf8"));
const domains=presentBrainDomains(example,{nodes:[]} as never);
const expected={global:"/brand/brain/brain-global.webp",history:"/brand/brain/brain-history.webp",geography:"/brand/brain/brain-geography.webp",science:"/brand/brain/brain-science.webp","arts-culture":"/brand/brain/brain-arts-culture.webp",economics:"/brand/brain/brain-economy.webp","politics-institutions":"/brand/brain/brain-politics-institutions.webp",sport:"/brand/brain/brain-sport.webp"};
assert.deepEqual(BRAIN_ASSETS_V1,expected);
assert.equal(brainAssetV1(null),expected.global);
assert.equal(brainAssetV1("unknown"),expected.global);
for(const slug of [null,...domains.map(d=>d.slug)]){
 const html=renderToStaticMarkup(React.createElement(BrainVisualV2,{activeSlug:slug,priority:true}));
 assert.equal((html.match(/<img /g)??[]).length,1);
 assert.doesNotMatch(html,/<svg|<path|data-zone|NaN/);
 assert.ok(html.includes(encodeURIComponent(brainAssetV1(slug))));
 assert.match(html,/width="1254" height="1254"/);
 assert.match(html,/alt=""/);
 if(slug) assert.match(html,/loading="lazy"/);
}
for(const domain of domains){
 const before=structuredClone(domain);
 const html=renderToStaticMarkup(React.createElement(BrainDomainOverview,{domain,themes:[]}));
 assert.ok(html.includes(encodeURIComponent(brainAssetV1(domain.slug))));
 assert.ok(html.includes(domain.rating.value));
 assert.deepEqual(domain,before);
}
const html=renderToStaticMarkup(React.createElement(BrainOverview,{domains}));
assert.equal((html.match(/<h1/g)??[]).length,1);
assert.ok((html.match(/data-domain=/g)??[]).length>=7,"Seven domain links coexist with decorative 3D image layers");
assert.equal((html.match(/class="brain-control-v2/g)??[]).length,7);
for(const domain of domains){
 assert.ok(html.includes(`href="${domain.href}"`),`Domain directly opens ${domain.name}`);
 assert.ok(html.includes(`data-domain="${domain.slug}"`));
}
assert.match(html,/Explore tes forces dans les 7 domaines/);
assert.match(html,/Explorer mes savoirs/);
assert.match(html,/class="brain-orbit-v11"/);
assert.match(html,/class="brain-orbit-center-v11"/);
assert.match(html,/sizes="\(min-width: 1024px\) 400px/);
for (const slot of ["left-top","left-middle","left-bottom","right-top","right-middle","right-bottom","bottom"]) {
  assert.ok(html.includes(`data-orbit="${slot}"`),`Expected positioned domain ${slot}`);
}
assert.equal((html.match(/data-orbit=/g)??[]).length,7,"Exactly seven navigable cards around the brain");
assert.match(html,/Tous les domaines du cerveau/);
const interactiveCode=readFileSync("components/brain/brain-explorer-v2.tsx","utf8");
assert.match(interactiveCode,/onPointerEnter=/);
assert.match(interactiveCode,/onPointerLeave=/);
assert.match(interactiveCode,/onFocus=/);
assert.match(interactiveCode,/onBlur=/);
assert.match(interactiveCode,/activeSlug=\{activeDomain\?\.slug \?\? null\}/);
assert.doesNotMatch(html,/<dialog|Tout afficher|Explorer ce domaine|aria-haspopup="dialog"|brain-domain-dialog/);
assert.doesNotMatch(html,/🧠|mastery|confidence/i);
assert.match(readFileSync("app/protected/brain/page.tsx","utf8"),/presentBrainDomains/);
assert.match(readFileSync("app/protected/brain/[domainSlug]/page.tsx","utf8"),/presentBrainDomains/);
assert.match(readFileSync("lib/progression/brain-presentation-v1.ts","utf8"),/ratingValue: domain\.rating/);
for(const name of ["brain-overview","brain-domain-overview","brain-visual-v2","brain-explorer-v2"]){
 assert.doesNotMatch(readFileSync(`components/brain/${name}.tsx`,"utf8"),/fetch\(|#[0-9a-f]{3,8}\b|https?:\/\/|dangerouslySetInnerHTML|window\.innerWidth/i);
}
const css=readFileSync("app/globals.css","utf8");
assert.match(css,/\.brain-domain-link-v11/);
assert.match(css,/\.brain-orbit-center-v11\s*\{\s*grid-column:\s*2;\s*grid-row:\s*1 \/ span 3;/);
assert.match(css,/\.brain-domain-link-v11\[data-orbit="bottom"\]\s*\{\s*grid-column:\s*2;/);
assert.match(css,/@media \(min-width: 640px\) and \(max-width: 1023px\)/);
assert.match(css,/\.brain-visual-v2 \{ position: relative; aspect-ratio: 1/);
assert.match(css,/prefers-reduced-motion/);
console.log("PASS Brain UX V1.1: compact visual, seven accessible direct domain links, no redundant modal, protected domain pages and assets");
