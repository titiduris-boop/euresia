import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { buildFactorySteps, buildLearningCardPayloadV1, factoryMissionErrors, loadApprovedContent } from "./content/mission-factory-v1.mjs";

// Follow the existing static TSX test convention; no server, env or network.
const root = new URL("../", import.meta.url);
registerHooks({
  resolve(specifier, context, nextResolve) {
    const url = specifier.startsWith("@/") ? new URL(specifier.slice(2), root)
      : specifier.startsWith(".") ? new URL(specifier, context.parentURL) : null;
    if (url && !existsSync(fileURLToPath(url))) {
      for (const extension of [".ts", ".tsx"]) {
        if (existsSync(fileURLToPath(url) + extension)) return {
          url: pathToFileURL(fileURLToPath(url) + extension).href, shortCircuit: true,
        };
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith(".tsx")) return {
      format: "module",
      source: ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
        compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
      }).outputText,
      shortCircuit: true,
    };
    return nextLoad(url, context);
  },
});
const { LearningCardV1, DiscoveryCard, LearningCardMobilePanel } = await import("../components/learning/learning-card-v1.tsx");
const approved = loadApprovedContent();
assert.ok(approved.length > 0, "At least one approved content must be tested");
const mapping = {
  title: "title", coreIdea: "core_idea", explanation: "explanation",
  context: "context", whyItMatters: "why_it_matters", memoryHook: "memory_hook", body: "core_idea",
};
for (const { content } of approved) {
  const before = structuredClone(content);
  const payload = buildLearningCardPayloadV1(content);
  assert.equal(payload.kind, "learning_card_v1");
  for (const [publicField, editorialField] of Object.entries(mapping)) {
    assert.equal(payload[publicField], content[editorialField]);
  }
  const expectedFields = Object.entries(mapping)
    .filter(([publicField, editorialField]) => publicField === "body" || content[editorialField])
    .map(([publicField]) => publicField);
  assert.deepEqual(Object.keys(payload).sort(), ["kind", ...expectedFields].sort());
  assert.deepEqual(content, before, "No source mutation");
  const node = { id: "node", slug: content.slug, chapter_id: "chapter", validation_status: "validated" };
  const mission = { slug: content.slug, chapter_id: "chapter", validation_status: "validated" };
  const interactions = content.interactions.map((interaction: { slug: string }, i: number) => ({
    id: `interaction-${i}`, slug: interaction.slug, knowledge_node_id: node.id, validation_status: "validated",
  }));
  const steps = buildFactorySteps(content, interactions);
  assert.deepEqual(content, before, "Building steps must not mutate editorial content");
  assert.deepEqual(steps.map(({ role }) => role), ["discovery", "comprehension", "reactivation", "challenge"]);
  assert.deepEqual(steps.map(({ position }) => position), [1, 2, 3, 4]);
  assert.equal(steps[0].interaction_id, null);
  assert.deepEqual(steps.slice(1).map(({ interaction_id }) => interaction_id), interactions.map(({ id }) => id));
  assert.equal(new Set(steps.slice(1).map(({ interaction_id }) => interaction_id)).size, 3);
  assert.deepEqual(steps.slice(1).map(({ public_payload }) => public_payload), [{}, {}, {}]);
  assert.deepEqual(factoryMissionErrors(content, node, mission, steps, interactions), []);
  const checkBroken = (mutate: (broken: typeof steps) => void) => {
    const broken = structuredClone(steps); mutate(broken);
    assert.ok(factoryMissionErrors(content, node, mission, broken, interactions).length > 0);
  };
  for (const field of Object.keys(payload)) {
    checkBroken((broken) => { broken[0].public_payload[field] = "drift"; });
    checkBroken((broken) => { delete broken[0].public_payload[field]; });
  }
  for (const forbidden of ["solution", "accepted_answers", "correct_option_id", "private_data", "user_id"]) {
    const polluted = { ...content, [forbidden]: "PRIVATE_SENTINEL" };
    assert.deepEqual(buildLearningCardPayloadV1(polluted), payload);
    checkBroken((broken) => { broken[0].public_payload[forbidden] = "PRIVATE_SENTINEL"; });
  }
  checkBroken((broken) => { broken[0].interaction_id = interactions[0].id; });
  checkBroken((broken) => { broken[2].interaction_id = broken[1].interaction_id; });
  checkBroken((broken) => { broken[2].role = "challenge"; });
  checkBroken((broken) => { broken[2].position = 4; });
  checkBroken((broken) => { broken.pop(); });
  assert.ok(factoryMissionErrors(content, node, mission, steps,
    interactions.map((i) => ({ ...i, knowledge_node_id: "other-node" }))).length > 0);
  assert.ok(factoryMissionErrors(content, node, mission, steps,
    interactions.map((i) => ({ ...i, validation_status: "draft" }))).length > 0);
  assert.ok(factoryMissionErrors(content, node, mission, steps,
    [...interactions].reverse().map((i, index) => ({ ...i, id: interactions[index].id }))).length > 0);
  const legacy = structuredClone(steps);
  legacy[0].public_payload = { body: content.core_idea };
  assert.deepEqual(factoryMissionErrors(content, node, mission, legacy, interactions), []);

  const html = renderToStaticMarkup(React.createElement(LearningCardV1, { payload }));
  const discoveryHtml = renderToStaticMarkup(React.createElement(DiscoveryCard, { payload }));
  assert.equal(discoveryHtml, html, "Runner renderer must select the full card");
  const escaped = (text: string) => renderToStaticMarkup(React.createElement("p", null, text)).slice(3, -4);
  const labels = ["À retenir", "Comprendre", "Contexte", "Pourquoi c'est important"];
  if (payload.memoryHook) labels.push("Mémo");
  for (const label of labels) {
    assert.ok(html.includes(escaped(label)));
  }
  for (const field of Object.keys(mapping).filter((key) => key !== "body")) {
    assert.ok(html.includes(escaped(payload[field])), `Full editorial ${field} rendered without truncation`);
  }
}
const content = approved.find(({ content }) => content.slug === "chute-mur-berlin-1989")!.content;
for (const memory_hook of [undefined, null, "", "   "]) {
  const withoutMemo = { ...content, memory_hook };
  const payload = buildLearningCardPayloadV1(withoutMemo);
  assert.equal(Object.hasOwn(payload, "memoryHook"), false);
  assert.ok(!renderToStaticMarkup(React.createElement(LearningCardV1, { payload })).includes("Mémo"));
  const node = { id: "node", slug: content.slug, chapter_id: "chapter", validation_status: "validated" };
  const mission = { slug: content.slug, chapter_id: "chapter", validation_status: "validated" };
  const interactions = content.interactions.map((i: { slug: string }) => ({
    id: i.slug, slug: i.slug, knowledge_node_id: node.id, validation_status: "validated",
  }));
  const steps = buildFactorySteps(withoutMemo, interactions);
  assert.deepEqual(factoryMissionErrors(withoutMemo, node, mission, steps, interactions), []);
  steps[0].public_payload.memoryHook = "Invented memo";
  assert.ok(factoryMissionErrors(withoutMemo, node, mission, steps, interactions).length > 0);
}
const sentinel = '<script>alert("x")</script>';
const sentinelPayload = buildLearningCardPayloadV1(Object.fromEntries([
  ...Object.values(mapping).map((field) => [field, sentinel]),
]));
const safeHtml = renderToStaticMarkup(React.createElement(LearningCardV1, { payload: sentinelPayload }));
assert.ok(!safeHtml.includes("<script"));
assert.ok(safeHtml.includes("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;"));
const legacyHtml = renderToStaticMarkup(React.createElement(DiscoveryCard, { payload: { body: "Legacy discovery" } }));
assert.ok(legacyHtml.includes("Legacy discovery"));
assert.ok(!legacyHtml.includes("Comprendre"));
const richLegacy = renderToStaticMarkup(React.createElement(DiscoveryCard, {
  payload: { eyebrow: "1598 · France", title: "Legacy title", body: sentinel },
}));
assert.ok(richLegacy.includes("1598 · France") && richLegacy.includes("Legacy title"));
assert.ok(!richLegacy.includes("<script"));
for (const payload of [null, [], {}, { kind: "learning_card_v2", body: "Legacy discovery" },
  { kind: "learning_card_v1", title: 42, body: "Legacy discovery" }]) {
  assert.doesNotThrow(() => renderToStaticMarkup(React.createElement(DiscoveryCard, { payload })));
}
const runner = readFileSync(new URL("../components/mission-runner.tsx", import.meta.url), "utf8");
assert.match(runner, /<DiscoveryCard\s+payload=\{currentStep.publicPayload\}/);
assert.match(runner, /onContinue=\{goNext\}/);
const uiSource = readFileSync(new URL("../components/learning/learning-card-v1.tsx", import.meta.url), "utf8");
assert.match(uiSource, /Continuer/);
assert.match(uiSource, /headingRef.current\?\.focus\(\)/);
assert.doesNotMatch(uiSource, /window.innerWidth|dangerouslySetInnerHTML/);
const payload = buildLearningCardPayloadV1(content);
const responsiveHtml = renderToStaticMarkup(React.createElement(LearningCardV1, { payload }));
assert.match(responsiveHtml, /class="md:hidden"/);
assert.match(responsiveHtml, /class="hidden md:block"/);
const desktopHtml = responsiveHtml.split('class="hidden md:block"')[1];
const escapedTitle = renderToStaticMarkup(React.createElement("p", null, payload.title)).slice(3, -4);
assert.ok(desktopHtml.includes(`<h1 class="text-2xl leading-tight md:text-3xl">${escapedTitle}</h1>`));
assert.ok(!desktopHtml.includes('tabindex="-1"'), "Desktop headings remain unchanged");
for (const panel of [1, 2, 3] as const) {
  const headingRef = React.createRef<HTMLHeadingElement>();
  const html = renderToStaticMarkup(React.createElement(LearningCardMobilePanel, { payload, panel, headingRef }));
  assert.ok(html.includes(`${panel} sur 3`));
  const escaped = (text: string) => renderToStaticMarkup(React.createElement("p", null, text)).slice(3, -4);
  assert.equal(html.includes(escaped(payload.title)), panel === 1, `Panel ${panel}: full title only on first panel`);
  const focusHeading = panel === 1 ? payload.title : panel === 2 ? "Comprendre" : "Contexte";
  const headingTag = panel === 1 ? "h1" : "h2";
  assert.ok(html.includes(`<${headingTag} tabindex="-1" class="${panel === 1 ? "text-2xl leading-tight" : "text-base font-semibold"} focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">${escaped(focusHeading)}</${headingTag}>`),
    `Panel ${panel}: relevant heading is the focus target`);
  assert.equal((html.match(/tabindex="-1"/g) ?? []).length, 1);
  assert.equal(html.includes("<h1"), panel === 1);
  const visible = panel === 1 ? ["coreIdea"] : panel === 2 ? ["explanation"] : ["context", "whyItMatters", "memoryHook"];
  for (const field of ["coreIdea", "explanation", "context", "whyItMatters", "memoryHook"]) {
    assert.equal(html.includes(escaped(payload[field])), visible.includes(field), `Panel ${panel}: ${field} visibility`);
  }
  assert.ok(html.includes(panel === 1 ? "Comprendre" : panel === 2 ? "Approfondir" : "Continuer"));
  assert.equal(html.includes("Retour"), panel > 1);
  assert.equal(html.includes("Continuer"), panel === 3);
  assert.equal(html.includes("tabindex=\"-1\""), true);
}
const noMemoPanel = renderToStaticMarkup(React.createElement(LearningCardMobilePanel, {
  payload: { ...payload, memoryHook: undefined }, panel: 3,
}));
assert.ok(!noMemoPanel.includes("Mémo"));

// Exercise the real presentation callbacks without a browser test dependency.
const { Button } = await import("../components/ui/button.tsx");
let advances = 0, backs = 0, continuations = 0;
function buttons(tree: React.ReactNode): Array<React.ReactElement<{ onClick?: () => void }>> {
  const found: Array<React.ReactElement<{ onClick?: () => void }>> = [];
  React.Children.forEach(tree, (child) => {
    if (!React.isValidElement(child)) return;
    const element = child as React.ReactElement<{ children?: React.ReactNode; onClick?: () => void }>;
    if (element.type === Button) found.push(element);
    else if (typeof element.type === "function") found.push(...buttons((element.type as (props: unknown) => React.ReactNode)(element.props)));
    else found.push(...buttons(element.props.children));
  });
  return found;
}
for (const panel of [1, 2, 3] as const) {
  const tree = LearningCardMobilePanel({ payload, panel,
    onAdvance: () => { advances++; }, onBack: () => { backs++; }, onContinue: () => { continuations++; },
  });
  const actions = buttons(tree);
  assert.equal(actions.length, panel === 1 ? 1 : 2);
  actions[0].props.onClick?.();
  assert.equal(continuations, panel === 3 ? 1 : 0, "Only the last mobile panel continues the Mission, once");
  if (panel > 1) actions[1].props.onClick?.();
}
assert.equal(advances, 2);
assert.equal(backs, 2);
assert.equal(continuations, 1);
assert.doesNotMatch(readFileSync(new URL("../components/learning/learning-card-v1.tsx", import.meta.url), "utf8"), /dangerouslySetInnerHTML/);
console.log(`✅ Learning Cards V1: ${approved.length} exact mappings, public allowlist, immutability, four steps, strict audits, full static rendering, optional memo, escaped HTML and legacy runner fallback`);
