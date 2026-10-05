import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
await import("./test-brain-v1.mts");
const { BrainVisualV2 } = await import("../components/brain/brain-visual-v2.tsx");
const { BRAIN_ASSETS_V1, brainAssetV1 } = await import("../lib/brand/brain-assets-v1.ts");
const { BrainOverview } = await import("../components/brain/brain-overview.tsx");
const { BrainDomainOverview } = await import("../components/brain/brain-domain-overview.tsx");
const { presentBrainDomains } = await import("../lib/progression/brain-presentation-v1.ts");
const example = JSON.parse(readFileSync("docs/player-progression-v1.example.json", "utf8"));
const domains = presentBrainDomains(example, { nodes: [] } as never);
const expected = {global: "/brand/brain/brain-global.webp", history: "/brand/brain/brain-history.webp", geography: "/brand/brain/brain-geography.webp", science: "/brand/brain/brain-science.webp", "arts-culture": "/brand/brain/brain-arts-culture.webp", economics: "/brand/brain/brain-economy.webp", "politics-institutions": "/brand/brain/brain-politics-institutions.webp", sport: "/brand/brain/brain-sport.webp"};
assert.deepEqual(BRAIN_ASSETS_V1, expected);
assert.equal(brainAssetV1(null), expected.global);
assert.equal(brainAssetV1("unknown"), expected.global);
for (const slug of [null, ...domains.map(d => d.slug)]) {
  const html = renderToStaticMarkup(React.createElement(BrainVisualV2, {activeSlug: slug, priority: true}));
  assert.equal((html.match(/<img /g) ?? []).length, 1, "Only one Brain image mounted");
  assert.doesNotMatch(html, /<svg|<path|data-zone|NaN/);
  assert.ok(html.includes(encodeURIComponent(brainAssetV1(slug))));
  assert.match(html, /width="1254" height="1254"/);
  assert.match(html, /alt=""/);
  assert.match(html, /sizes="/);
  if (slug) assert.match(html, /loading="lazy"/);
}
for (const domain of domains) {
  const before = structuredClone(domain);
  const html = renderToStaticMarkup(React.createElement(BrainDomainOverview, {domain, themes: []}));
  assert.ok(html.includes(encodeURIComponent(brainAssetV1(domain.slug))));
  assert.ok(html.includes(domain.rating.value));
  assert.deepEqual(domain, before);
}
const html = renderToStaticMarkup(React.createElement(BrainOverview, { domains }));
for (const domain of domains) {
  assert.ok(html.includes(`data-domain="${domain.slug}"`)); assert.ok(html.includes(domain.rating.value));
}
assert.equal((html.match(/<h1/g) ?? []).length, 1);
assert.doesNotMatch(html, /🧠|mastery|confidence/i);
for (const path of ["lib/progression/brain-presentation-v1.ts", "app/protected/brain/page.tsx", "app/protected/brain/[domainSlug]/page.tsx"]) {
  assert.equal(readFileSync(path, "utf8"), execFileSync("git", ["show", `HEAD:${path}`], { encoding: "utf8" }).replace("Connaissances en développement", "En progression"));
}
for (const name of ["brain-overview", "brain-domain-modules", "brain-domain-overview", "brain-visual-v1", "brain-visual-v2", "brain-explorer-v2"]) {
  assert.doesNotMatch(readFileSync(`components/brain/${name}.tsx`, "utf8"), /fetch\(|#[0-9a-f]{3,8}\b|https?:\/\/|dangerouslySetInnerHTML|window.innerWidth/i);
}
console.log("Brain Design V1: canonical 3D assets, exact data/routes/KR contract, token colors, semantic intensity, accessible legend and responsive layout PASS");

const { BrainExplorerViewV2, BrainDomainContextV2 } = await import("../components/brain/brain-explorer-v2.tsx");
const inactive = renderToStaticMarkup(React.createElement(BrainExplorerViewV2, {domains,selected:null,preview:null,onSelect:()=>{},onPreview:()=>{}}));
assert.doesNotMatch(inactive, /<dl|Explorer ce domaine/);
assert.match(inactive, /Choisis un domaine/);
for (const domain of domains) {
  const contextual = renderToStaticMarkup(React.createElement(BrainExplorerViewV2, {domains,selected:domain.slug,preview:null,onSelect:()=>{},onPreview:()=>{}}));
  assert.equal((contextual.match(/<dl/g)??[]).length,1);
  assert.equal((contextual.match(/aria-pressed="true"/g)??[]).length,1);
  assert.match(contextual, /Vues/); assert.ok(contextual.includes(domain.href));
  assert.ok(contextual.includes(domain.rating.status)); assert.ok(contextual.includes(domain.intensityLabel));
  const facts = renderToStaticMarkup(React.createElement(BrainDomainContextV2,{domain}));
  for (const label of ['Vues','À revoir','À consolider','En apprentissage','Maîtrisées']) assert.ok(facts.includes(label));
}
// Invoke actual accessible domain controls; illustrations have no hit targets.
let selected: string|null=null, preview: string|null=null;
const props = () => ({domains,selected,preview,onSelect:(slug:string|null)=>{selected=slug},onPreview:(slug:string|null)=>{preview=slug}});
const controlTree = BrainExplorerViewV2(props());
function controls(node: React.ReactNode): React.ReactElement[] {
  const found: React.ReactElement[]=[];
  React.Children.forEach(node, child=> {if(!React.isValidElement(child))return; const el=child as React.ReactElement<{children?:React.ReactNode}>;if(el.type==='button')found.push(el);found.push(...controls(el.props.children));});
  return found;
}
const control = controls(controlTree)[0] as React.ReactElement<{onFocus:()=>void;onClick:(event:{currentTarget:{focus:()=>void}})=>void;onPointerEnter:(event:{pointerType:string})=>void;}>;
control.props.onFocus(); assert.equal(preview,'history');
const explorer = controlTree as React.ReactElement<{onBlur:(event:{currentTarget:{contains:(target:unknown)=>boolean};relatedTarget:unknown})=>void;onPointerLeave:(event:{pointerType:string})=>void}>;
explorer.props.onBlur({currentTarget:{contains:()=>true},relatedTarget:{}}); assert.equal(preview,'history');
explorer.props.onBlur({currentTarget:{contains:()=>false},relatedTarget:null}); assert.equal(preview,null);
control.props.onPointerEnter({pointerType:'mouse'});assert.equal(preview,'history');
explorer.props.onPointerLeave({pointerType:'mouse'});assert.equal(preview,null);
control.props.onClick({currentTarget:{focus:()=>{}}});assert.equal(selected,'history');
control.props.onPointerEnter({pointerType:'touch'});assert.equal(preview,null);
assert.match(renderToStaticMarkup(BrainExplorerViewV2(props())), /href="\/protected\/brain\/history"/);
// A temporary preview never replaces a persistent click/touch selection.
const secondControl = controls(controlTree)[1] as typeof control;
secondControl.props.onPointerEnter({pointerType:'mouse'});
assert.equal(preview,'geography'); assert.equal(selected,'history');
assert.match(renderToStaticMarkup(BrainExplorerViewV2(props())), new RegExp(`href="/protected/brain/${selected}"`));
explorer.props.onPointerLeave({pointerType:'mouse'});
assert.equal(preview,null); assert.equal(selected,'history');
assert.match(renderToStaticMarkup(BrainExplorerViewV2(props())), /href="\/protected\/brain\/history"/);
secondControl.props.onFocus();
explorer.props.onBlur({currentTarget:{contains:()=>true},relatedTarget:{}});
assert.equal(preview,'geography');
explorer.props.onBlur({currentTarget:{contains:()=>false},relatedTarget:null});
assert.equal(preview,null); assert.equal(selected,'history');
secondControl.props.onPointerEnter({pointerType:'touch'});
secondControl.props.onClick({currentTarget:{focus:()=>{}}});
explorer.props.onPointerLeave({pointerType:'touch'});
assert.equal(selected,'geography'); assert.equal(preview,null);
assert.match(renderToStaticMarkup(BrainExplorerViewV2(props())), new RegExp(`href="/protected/brain/${selected}"`));
const floating = renderToStaticMarkup(BrainExplorerViewV2(props()));
assert.match(floating, /<dialog[^>]*aria-modal="true"[^>]*aria-labelledby="brain-domain-dialog-title"/);
assert.match(floating, /aria-expanded="true"/);
const dismissible = BrainExplorerViewV2(props()) as React.ReactElement<{onKeyDown:(event:{key:string;stopPropagation:()=>void})=>void}>;
dismissible.props.onKeyDown({key:'Escape',stopPropagation:()=>{}});
assert.equal(selected,null); assert.equal(preview,null);
assert.doesNotMatch(renderToStaticMarkup(BrainExplorerViewV2(props())), /brain-popover-v2|<dl/);
const explorerSource=readFileSync('components/brain/brain-explorer-v2.tsx','utf8');
assert.match(explorerSource,/dialog\?\.showModal\(\)/);
assert.match(explorerSource,/opener.focus/);
assert.match(explorerSource,/onCancel=/);
assert.match(explorerSource,/event.target === event.currentTarget/);
const css=readFileSync('app/globals.css','utf8');
assert.match(css,/\.brain-domain-dialog-v2/);
assert.match(css,/\.brain-visual-v2 \{ position: relative; aspect-ratio: 1/);
assert.match(css,/\.brain-control-v2\[data-placement="bottom"\]/);
console.log('PASS Brain V2: central 3D image, seven branded controls, context-only real stats, hover/focus/touch selection and frozen detail routes');

assert.match(css, /prefers-reduced-motion/);
for (const path of ["components/brain/brain-visual-v1.tsx", "components/brain/brain-visual-v2.tsx"]) assert.doesNotMatch(readFileSync(path, "utf8"), /BRAIN_ZONES|<svg|<path|onClick|onPointerEnter/);
const previewHtml = renderToStaticMarkup(BrainExplorerViewV2({domains, selected:"history", preview:"science", onSelect:()=>{}, onPreview:()=>{}}));
assert.ok(previewHtml.includes(encodeURIComponent(expected.science)));
assert.match(previewHtml, /href="\/protected\/brain\/history"/);
const hoverOnly = renderToStaticMarkup(BrainExplorerViewV2({domains, selected:null, preview:"history", onSelect:()=>{}, onPreview:()=>{}}));
assert.doesNotMatch(hoverOnly, /<dialog|<dl|Explorer ce domaine/);
