import './test-learning-cards-v1.mts';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildLearningCardPayload, buildFactorySteps, factoryMissionErrors, loadApprovedContent } from './content/mission-factory-v1.mjs';
const { DiscoveryCard, LearningCardMobilePanel } = await import('../components/learning/learning-card-v1.tsx');
for (const {content} of loadApprovedContent()) {
  const before = structuredClone(content);
  const payload = buildLearningCardPayload(content);
  assert.equal(payload.kind, 'learning_card_v2');
  assert.deepEqual(payload.keyPoints, content.key_points);
  if (content.diagram) {
    assert.deepEqual(payload.diagram,content.diagram);
    assert.notEqual(payload.diagram.nodes,content.diagram.nodes);
    assert.throws(()=>buildLearningCardPayload({...content,diagram:{...content.diagram,secret:'PRIVATE_SENTINEL'}}));
  }
  assert.ok(!Object.hasOwn(buildLearningCardPayload({...content,diagram:undefined}),'diagram'));
  assert.deepEqual(Object.keys(payload).sort(), ['kind','title','coreIdea','explanation','context','whyItMatters','body','keyPoints', ...(content.memory_hook ? ['memoryHook'] : []), ...(content.common_misconception ? ['misconception'] : []), ...(content.diagram ? ['diagram'] : [])].sort());
  const node = {id:'node',slug:content.slug,chapter_id:'chapter',validation_status:'validated'};
  const mission = {slug:content.slug,chapter_id:'chapter',validation_status:'validated'};
  const interactions = content.interactions.map((i: {slug:string}) => ({id:i.slug,slug:i.slug,knowledge_node_id:'node',validation_status:'validated'}));
  const steps = buildFactorySteps(content, interactions);
  assert.deepEqual(factoryMissionErrors(content,node,mission,steps,interactions), []);
  for (const key of Object.keys(payload)) {
    const broken = structuredClone(steps); delete broken[0].public_payload[key];
    if (key === "diagram") assert.deepEqual(factoryMissionErrors(content,node,mission,broken,interactions), []);
    else assert.ok(factoryMissionErrors(content,node,mission,broken,interactions).length);
  }
  for (const forbidden of ['connections','schema_version','editorial_review','sources','interactions','solution','correct_option_id','accepted_answers']) {
    const broken = structuredClone(steps); broken[0].public_payload[forbidden] = 'PRIVATE_SENTINEL';
    assert.ok(factoryMissionErrors(content,node,mission,broken,interactions).length);
  }
  assert.deepEqual(buildLearningCardPayload({...content, secret:'PRIVATE_SENTINEL'}), payload);
  assert.throws(() => buildFactorySteps({...content,editorial_review:{status:'pending'}},interactions));
  assert.throws(() => buildFactorySteps(content,[...interactions].reverse()));
  assert.throws(() => buildLearningCardPayload({...content,key_points:['x']}));
  const html = renderToStaticMarkup(React.createElement(DiscoveryCard,{payload}));
  const escape = (s: string) => renderToStaticMarkup(React.createElement('p',null,s)).slice(3,-4);
  const desktop = html;
  for (const point of payload.keyPoints) assert.ok(!desktop.replace(/<details[\s\S]*?<\/details>/g, "").includes(escape(point)), "Panel 1 never duplicates complete keyPoints");
  for (const panel of [1,2,3] as const) {
    const rendered = renderToStaticMarkup(React.createElement(LearningCardMobilePanel,{payload,panel}));
    assert.ok(rendered.includes(`${panel} / 3`));
    const disclosure = rendered.match(/<details[\s\S]*?<\/details>/)![0];
    assert.ok(!disclosure.includes(' open='), 'Long content closed by default');
    assert.ok(disclosure.includes(escape(payload.explanation)));
    assert.ok(disclosure.includes(escape(payload.context)));
    assert.ok(disclosure.includes('Approfondir'));
    if (panel === 1) { assert.ok(rendered.includes(escape(payload.coreIdea))); assert.ok(rendered.includes('aria-label="Carte conceptuelle"')); }
    if (panel === 3) { assert.ok(rendered.includes(escape(payload.whyItMatters))); if (payload.memoryHook) assert.ok(rendered.includes(escape(payload.memoryHook))); }

    assert.equal(rendered.includes('aria-label="Points clés"'), panel === 2);
    if (panel === 2) for (const point of payload.keyPoints) assert.ok(rendered.includes(escape(point)));
    if (panel === 1) {
      if (payload.diagram) for (const label of payload.diagram.nodes) assert.ok(rendered.includes(escape(label)));
      else assert.equal((rendered.match(/text-foreground">[^<]+<\/p>/g) ?? []).length, payload.keyPoints.length);
    }
    assert.equal(rendered.includes('>Comprendre</h2>'), panel === 2);
    if (payload.misconception) {
      assert.equal(rendered.includes('aria-label="À ne pas confondre"'), panel === 2);
      if (panel === 2) {
        assert.ok(rendered.includes(escape(payload.misconception.claim)));
        assert.ok(rendered.includes(escape(payload.misconception.correction)));
      }
    }
  }
  assert.deepEqual(content,before);
  const noMisconception = buildLearningCardPayload({...content,common_misconception:undefined});
  assert.ok(!Object.hasOwn(noMisconception,'misconception'));
  assert.equal(buildLearningCardPayload({...content,schema_version:'1.0'}).kind,'learning_card_v1');
}
const content = loadApprovedContent()[0].content;
const html = renderToStaticMarkup(React.createElement(LearningCardMobilePanel,{payload:buildLearningCardPayload({...content,key_points:['<script>x</script>','second','third']}),panel:2}));
assert.ok(!html.includes('<script>')); assert.ok(html.includes('&lt;script&gt;'));
console.log('✅ Learning Card V2: mapping, strict allowlist, pending guard, mobile 3 panels, desktop, optional misconception, fallbacks and escaping');

const { readFileSync } = await import('node:fs');
const source = readFileSync(new URL('../components/learning/learning-card-v1.tsx', import.meta.url), 'utf8');
assert.match(source, /min-w-0 break-words \[overflow-wrap:anywhere\]/);
assert.doesNotMatch(source, /truncate|line-clamp|dangerouslySetInnerHTML|min-w-\[|w-\[|overflow-hidden/);
assert.match(source, /headingRef.current\?\.focus\(\)/);
assert.match(source, /tabIndex=\{headingRef && index === 0 \? -1 : undefined\}/);
const payload = buildLearningCardPayload(content);
for (const panel of [1, 2, 3] as const) {
  const markup = renderToStaticMarkup(React.createElement(LearningCardMobilePanel, {payload, panel}));
  assert.ok(markup.includes(panel === 1 ? '<h1' : '<h2'));
  assert.ok(!markup.includes('https://'), 'Player card never renders sources URLs');
  const buttons = [...markup.matchAll(/<button([^>]+)>/g)];
  assert.ok(buttons.length);
  for (const button of buttons) {
    assert.match(button[1], /type="button"/);
    assert.match(button[1], /min-h-11/, 'All card touch targets at least 44px');
  }
}
console.log('Learning Card V2 static responsive, semantic, focus and 44px target checks PASS');

const { KnowledgeDiagramV1 } = await import('../components/learning/knowledge-diagram-v1.tsx');
const publicData = {title:'Concept',coreIdea:'Idée',diagram:{type:'concept_map' as const,nodes:['Un','Deux','Trois']}};
const diagram = renderToStaticMarkup(React.createElement(KnowledgeDiagramV1, {...publicData, secret:'PRIVATE_SENTINEL'} as never));
assert.ok(!diagram.includes('PRIVATE_SENTINEL'));
for (const value of [publicData.title,publicData.coreIdea,...publicData.diagram.nodes]) assert.ok(diagram.includes(value));
const diagramSource = readFileSync(new URL('../components/learning/knowledge-diagram-v1.tsx',import.meta.url),'utf8');
assert.doesNotMatch(source+diagramSource, /fetch\s*\(|dangerouslySetInnerHTML|<canvas|<image|https?:\/\//);
assert.doesNotMatch(diagramSource, /payload\.(explanation|context)|supabase|Date\./);
console.log('PASS V3: canonical full disclosure, immediate coreIdea, complete points/misconception, safe public-only concept map and V1 fallback');

// Editorial short labels and complete teaching points belong to different panels.
const longPoints = [
  "La position de hors-jeu s'évalue quand un coéquipier joue ou touche le ballon, et non quand le joueur le reçoit.",
  "Un point long doit rester intégralement disponible dans Comprendre. ".repeat(6),
  "Première ligne\nDeuxième ligne conservée, sans reformulation.",
];
const editorial = {...payload,keyPoints:longPoints,diagram:{type:'concept_map' as const,nodes:['Moment du ballon','Position seule ≠ infraction','Exceptions']}};
const beforeDiagram = structuredClone(editorial);
const seeing = renderToStaticMarkup(React.createElement(LearningCardMobilePanel,{payload:editorial,panel:1}));
const understanding = renderToStaticMarkup(React.createElement(LearningCardMobilePanel,{payload:editorial,panel:2}));
for (const point of longPoints) {
  const escaped = renderToStaticMarkup(React.createElement('p', null, point)).slice(3,-4);
  assert.ok(!seeing.includes(escaped)); assert.ok(understanding.includes(escaped));
}
for (const label of editorial.diagram.nodes) assert.ok(seeing.includes(label));
assert.deepEqual(editorial,beforeDiagram);
const withoutDiagram = renderToStaticMarkup(React.createElement(LearningCardMobilePanel,{payload:{...editorial,diagram:undefined},panel:1}));
assert.equal((withoutDiagram.match(/text-foreground">[^<]+<\/p>/g) ?? []).length, editorial.keyPoints.length);
for (const point of longPoints) assert.ok(!withoutDiagram.includes(point));
assert.doesNotMatch(diagramSource,/line-clamp|truncate|text-ellipsis|overflow-hidden|max-h(?:eight|-)|\.slice\(|\.substring\(/);
assert.match(diagramSource,/whitespace-pre-line/);
const diagramCss = readFileSync(new URL('../app/globals.css',import.meta.url),'utf8').slice(
  readFileSync(new URL('../app/globals.css',import.meta.url),'utf8').indexOf('  .knowledge-map-v1')
);
assert.match(diagramCss,/grid-template-columns: minmax\(0, 1fr\)/);
console.log('PASS V3 separation: short editorial labels or condensed fallback; complete keyPoints only in Comprendre; no clipping');

// Regression: persisted discovery payloads may lack the new local diagram field.
const offside = loadApprovedContent().find(({content}) => content.slug === 'regle-hors-jeu-football')!.content;
const offsidePayload = buildLearningCardPayload(offside);
const { knowledgeDiagramLabelsV1 } = await import('../lib/learning/knowledge-diagram-contract-v1.ts');
for (const diagram of [undefined, null, {}, {type:'concept_map',nodes:['',undefined,'Exceptions']},
  {type:'concept_map',nodes:['Moment du ballon', 'x'.repeat(50), 'Exceptions']}]) {
  const persisted = {...offsidePayload,diagram} as typeof offsidePayload;
  const before = structuredClone(persisted);
  assert.deepEqual(knowledgeDiagramLabelsV1(persisted), offside.diagram.nodes);
  const first = renderToStaticMarkup(React.createElement(LearningCardMobilePanel,{payload:persisted,panel:1}));
  const second = renderToStaticMarkup(React.createElement(LearningCardMobilePanel,{payload:persisted,panel:2}));
  for (const label of offside.diagram.nodes) assert.ok(first.includes(label));
  for (const point of persisted.keyPoints) {
    const escaped = renderToStaticMarkup(React.createElement('p',null,point)).slice(3,-4);
    assert.ok(!first.includes(escaped)); assert.ok(second.includes(escaped));
  }
  assert.deepEqual(persisted,before);
}
for (const keyPoints of [longPoints, ['', '   ', 'x'.repeat(80)], []]) {
  const labels = knowledgeDiagramLabelsV1({title:'Autre concept',coreIdea:'Une idée complète',keyPoints});
  for (const label of labels) { assert.ok(label.trim()); assert.ok(label.length <= 40); }
}
assert.deepEqual(knowledgeDiagramLabelsV1({...offsidePayload,diagram:{type:'concept_map',nodes:['Autre label','', 'Exceptions']}}),
  ['Autre label','Position seule ≠ infraction','Exceptions']);
console.log('PASS missing/invalid persisted diagram: exact offside labels, nonempty concise fallback, complete Comprendre and no payload mutation');
