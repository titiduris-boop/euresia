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
    assert.ok(rendered.includes(`${panel} sur 3`));
    const disclosure = rendered.match(/<details[\s\S]*?<\/details>/)![0];
    assert.ok(!disclosure.includes(' open='), 'Long content closed by default');
    assert.ok(disclosure.includes(escape(payload.explanation)));
    assert.ok(disclosure.includes(escape(payload.context)));
    assert.ok(disclosure.includes('Approfondir'));
    if (panel === 1) { assert.ok(rendered.includes(escape(payload.coreIdea))); }
    assert.equal(rendered.includes('aria-label="Carte conceptuelle"'), panel === 1 && Boolean(payload.diagram));
    if (panel === 3) { assert.ok(rendered.includes(escape(payload.whyItMatters))); if (payload.memoryHook) assert.ok(rendered.includes(escape(payload.memoryHook))); }

    assert.equal(rendered.includes('aria-label="Points clés"'), panel === 2);
    if (panel === 2) for (const point of payload.keyPoints) assert.ok(rendered.includes(escape(point)));
    if (panel === 1) {
      if (payload.diagram) for (const label of payload.diagram.nodes) assert.ok(rendered.includes(escape(label)));
      else assert.ok(!rendered.includes('knowledge-diagram-v1'));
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
assert.ok(!withoutDiagram.includes('aria-label="Carte conceptuelle"'));
assert.ok(!withoutDiagram.includes('<figure'));
assert.ok(!withoutDiagram.includes('knowledge-map-links-v1'));
for (const point of longPoints) assert.ok(!withoutDiagram.includes(point));
assert.doesNotMatch(diagramSource,/line-clamp|truncate|text-ellipsis|overflow-hidden|max-h(?:eight|-)|\.slice\(|\.substring\(/);
assert.match(diagramSource,/whitespace-pre-line/);
const diagramCss = readFileSync(new URL('../app/globals.css',import.meta.url),'utf8').slice(
  readFileSync(new URL('../app/globals.css',import.meta.url),'utf8').indexOf('  .knowledge-map-v1')
);
assert.match(diagramCss,/grid-template-columns: minmax\(0, 1fr\)/);
console.log('PASS V3 separation: valid editorial diagram only; complete keyPoints only in Comprendre; no clipping');

// Regression: missing or invalid persisted diagrams never produce a partial or synthetic map.
const offside = loadApprovedContent().find(({content}) => content.slug === 'regle-hors-jeu-football')!.content;
const offsidePayload = buildLearningCardPayload(offside);
const { isKnowledgeDiagramV1 } = await import('../lib/learning/knowledge-diagram-contract-v1.ts');
const invalidDiagrams: unknown[] = [
  undefined, null, {}, [], 'concept_map',
  {type:'timeline',nodes:['Exceptions']},
  {type:'concept_map',nodes:[]},
  {type:'concept_map',nodes:['Un','Deux','Trois','Quatre','Cinq']},
  {type:'concept_map',nodes:['',undefined,'Exceptions']},
  {type:'concept_map',nodes:['Moment du ballon','   ','Exceptions']},
  {type:'concept_map',nodes:['Moment du ballon', 'x'.repeat(41), 'Exceptions']},
  {type:'concept_map',nodes:['un deux trois quatre cinq six sept']},
  {type:'concept_map',nodes:['Première ligne\nDeuxième ligne']},
  {type:'concept_map',nodes:['Autre label','', 'Exceptions']},
  {type:'concept_map',nodes:['Exceptions'],secret:'PRIVATE_SENTINEL'},
];
for (const base of [payload, offsidePayload]) {
  for (const diagram of invalidDiagrams) {
    const persisted = {...base,diagram} as typeof base;
    const before = structuredClone(persisted);
    assert.equal(isKnowledgeDiagramV1(diagram), false);
    const direct = renderToStaticMarkup(React.createElement(KnowledgeDiagramV1,persisted));
    assert.equal(direct, '', 'Invalid diagrams render nothing, including for offside');
    const discovery = renderToStaticMarkup(React.createElement(DiscoveryCard,{payload:persisted}));
    assert.ok(!discovery.includes('<figure'));
    for (const panel of [1,2,3] as const) {
      const rendered = renderToStaticMarkup(React.createElement(LearningCardMobilePanel,{payload:persisted,panel}));
      assert.ok(!rendered.includes('aria-label="Carte conceptuelle"'));
      assert.ok(!rendered.includes('<figure'));
      assert.ok(!rendered.includes('knowledge-map-links-v1'));
      assert.ok(!rendered.includes('PRIVATE_SENTINEL'));
      assert.equal(rendered.includes('aria-label="Points clés"'), panel === 2);
      for (const point of persisted.keyPoints) {
        const escaped = renderToStaticMarkup(React.createElement('p',null,point)).slice(3,-4);
        assert.equal(rendered.includes(escaped), panel === 2);
      }
      if (panel === 1) {
        const escapedCore = renderToStaticMarkup(React.createElement('p',null,persisted.coreIdea)).slice(3,-4);
        assert.ok(rendered.includes(escapedCore), 'Core idea remains visible without a diagram');
        assert.ok(rendered.includes('Approfondir'));
        assert.ok(rendered.includes('Comprendre'));
      }
    }
    assert.deepEqual(persisted,before);
  }
}
for (const nodes of [['Un'], ['Un','Deux','Trois','Quatre'], ['<script>x</script>', 'x'.repeat(40), 'un deux trois quatre cinq six']]) {
  const valid = {...payload,diagram:{type:'concept_map' as const,nodes}};
  const before = structuredClone(valid);
  assert.ok(isKnowledgeDiagramV1(valid.diagram));
  for (const panel of [1,2,3] as const) {
    const rendered = renderToStaticMarkup(React.createElement(LearningCardMobilePanel,{payload:valid,panel}));
    assert.equal(rendered.includes('aria-label="Carte conceptuelle"'), panel === 1);
    if (panel === 1) {
      for (const label of nodes) {
        const escaped = renderToStaticMarkup(React.createElement('p',null,label)).slice(3,-4);
        assert.ok(rendered.includes(escaped), 'Valid editorial labels render exactly');
      }
      assert.ok(!rendered.includes('<script>'));
    }
  }
  assert.deepEqual(valid,before);
}
console.log('PASS diagram regression: valid editorial labels only; absent/invalid maps render nothing, including offside; complete points only in Comprendre; no mutation');
