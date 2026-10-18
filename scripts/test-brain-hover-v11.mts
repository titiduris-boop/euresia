import assert from "node:assert/strict";
import React from "react";
import Link from "next/link";
import { renderToStaticMarkup } from "react-dom/server";

await import("./player-progression-test-runtime.mts");
const { presentBrainDomains } = await import("../lib/progression/brain-presentation-v1.ts");
const { BrainExplorerViewV2 } = await import("../components/brain/brain-explorer-v2.tsx");
const { brainRatingIntensity } = await import("../lib/brand/brain-intensity-v3.ts");
const example = JSON.parse((await import("node:fs")).readFileSync("docs/player-progression-v1.example.json","utf8"));
const domains = presentBrainDomains(example,{nodes:[]} as never);
let hovered:string|null=null;
let keyboard:string|null=null;
const create=(hoveredSlug:string|null=hovered,keyboardSlug:string|null=keyboard)=>
  React.createElement(BrainExplorerViewV2,{domains,hoveredSlug,keyboardSlug,onHover:(slug:string|null)=>{hovered=slug},onKeyboardFocus:(slug:string|null)=>{keyboard=slug}});
const visual=(slug:string|null)=>
  renderToStaticMarkup(create(slug,null));
const defaultHtml=visual(null);
assert.match(defaultHtml,/Tous les domaines du cerveau/);
assert.equal((defaultHtml.match(/data-orbit=/g)??[]).length,7);
assert.equal((defaultHtml.match(/data-active="true"/g)??[]).length,0);
const ordered=["history","geography","economics","science","arts-culture","politics-institutions","sport"];
for(const domain of domains){
 const html=visual(domain.slug);
 const m=html.match(new RegExp(`data-domain="${domain.slug}"[^>]*--brain-opacity:([^;]+)`));
 assert.ok(m,`Missing ${domain.slug} visual layer`);
 assert.ok(Number(m[1])>=0.42,`${domain.slug} must have a visible hover spotlight`);
 assert.ok(html.includes(`data-domain="${domain.slug}" data-orbit="`));
 assert.ok(html.includes(`data-domain="${domain.slug}" data-orbit="${({
  history:"left-top",geography:"left-middle",economics:"left-bottom",science:"right-top",
  "arts-culture":"right-middle","politics-institutions":"right-bottom",sport:"bottom",
 } as Record<string,string>)[domain.slug]}" data-active="true"`));
 assert.match(html,/Aperçu du domaine/);
 const allLayerCount=(html.match(/brain-layer-/g)??[]).length;
 assert.ok(allLayerCount>=7,`Seven intensity layers remain for ${domain.slug}`);
 const unfocused=renderToStaticMarkup(create(null,null));
 assert.ok(unfocused.includes(`href="${domain.href}"`));
}
const jsx=BrainExplorerViewV2({
 domains, hoveredSlug:null, keyboardSlug:null,
 onHover:slug=>{hovered=slug}, onKeyboardFocus:slug=>{keyboard=slug},
});
const nav=React.Children.toArray(jsx.props.children).find((child):child is React.ReactElement=>
  React.isValidElement(child)&&child.type==="nav");
assert.ok(nav,"The centered brain and controls must live in one navigation element");
const links=React.Children.toArray(nav.props.children).filter((child):child is React.ReactElement=>
  React.isValidElement(child)&&child.type===Link);
assert.equal(links.length,7);
for(const slug of ordered){
 const card=links.find(link=>link.props["data-domain"]===slug);
 assert.ok(card,`Missing direct link for ${slug}`);
 const props=card.props;
 const domain=domains.find(d=>d.slug===slug)!;
 assert.equal(props.href,domain.href);
 hovered=null;keyboard=null;
 props.onPointerEnter({pointerType:"touch"});
 assert.equal(hovered,null,"Touch must navigate rather than preview");
 props.onPointerEnter({pointerType:"mouse"});
 assert.equal(hovered,slug,`Mouse hover must highlight ${slug}`);
 props.onPointerLeave({pointerType:"mouse"});
 assert.equal(hovered,null,`Mouse leave resets ${slug}`);
 props.onPointerEnter({pointerType:"pen"});
 assert.equal(hovered,slug,"Hover-capable pen is supported");
 props.onPointerCancel();
 assert.equal(hovered,null,"Pointer cancellation resets preview");
 props.onFocus({currentTarget:{matches:()=>false}});
 assert.equal(keyboard,null,"Mouse focus does not leave sticky selection");
 props.onFocus({currentTarget:{matches:()=>true}});
 assert.equal(keyboard,slug,"Keyboard focus restores matching brain light");
 props.onBlur();
 assert.equal(keyboard,null,"Keyboard blur restores overview");
 props.onKeyDown({key:"Escape"});
 assert.equal(hovered,null);
 assert.equal(keyboard,null);
}
const seenFocused=renderToStaticMarkup(create(null,"geography"));
assert.ok(seenFocused.includes('data-domain="geography" data-orbit="left-middle" data-active="true"'));
assert.match(seenFocused,/Aperçu du domaine/);
assert.match(defaultHtml,/data-domain="history" data-orbit="left-top" data-active="false"/);
assert.ok(brainRatingIntensity(null)<0.1,"Hover illumination is a visual affordance, never a replacement for rating intensity");
console.log("PASS Brain Hover UX V1.1.2: 7 mouse/pen previews, keyboard focus/blur, touch navigation, direct links, 7 illuminated layers, reset and no modal");
