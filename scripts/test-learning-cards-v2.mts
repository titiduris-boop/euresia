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
  assert.deepEqual(Object.keys(payload).sort(), ['kind','title','coreIdea','explanation','context','whyItMatters','body','keyPoints', ...(content.memory_hook ? ['memoryHook'] : []), ...(content.common_misconception ? ['misconception'] : [])].sort());
  const node = {id:'node',slug:content.slug,chapter_id:'chapter',validation_status:'validated'};
  const mission = {slug:content.slug,chapter_id:'chapter',validation_status:'validated'};
  const interactions = content.interactions.map((i: {slug:string}) => ({id:i.slug,slug:i.slug,knowledge_node_id:'node',validation_status:'validated'}));
  const steps = buildFactorySteps(content, interactions);
  assert.deepEqual(factoryMissionErrors(content,node,mission,steps,interactions), []);
  for (const key of Object.keys(payload)) {
    const broken = structuredClone(steps); delete broken[0].public_payload[key];
    assert.ok(factoryMissionErrors(content,node,mission,broken,interactions).length);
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
  const desktop = html.split('class="hidden md:block"')[1];
  for (const point of payload.keyPoints) assert.ok(desktop.includes(escape(point)));
  for (const panel of [1,2,3] as const) {
    const rendered = renderToStaticMarkup(React.createElement(LearningCardMobilePanel,{payload,panel}));
    assert.ok(rendered.includes(`${panel} / 3`));
    assert.equal(rendered.includes('aria-label="Points clés"'), panel === 1);
    if (panel === 1) for (const point of payload.keyPoints) assert.ok(rendered.includes(escape(point)));
    assert.equal(rendered.includes('aria-label="Comprendre"'), panel === 2);
    if (payload.misconception) {
      assert.equal(rendered.includes('aria-label="À ne pas confondre"'), panel === 3);
      if (panel === 3) {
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
const html = renderToStaticMarkup(React.createElement(DiscoveryCard,{payload:buildLearningCardPayload({...content,key_points:['<script>x</script>','second','third']})}));
assert.ok(!html.includes('<script>')); assert.ok(html.includes('&lt;script&gt;'));
console.log('✅ Learning Card V2: mapping, strict allowlist, pending guard, mobile 3 panels, desktop, optional misconception, fallbacks and escaping');
