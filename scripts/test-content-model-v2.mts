import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { loadContentCatalog, validateV2Fields, catalogErrors, normalizeText } from './content/catalog-v2.mjs';
import { validateContent } from './validate-content.mjs';
import { isKnowledgeDiagramV1 } from '../lib/learning/knowledge-diagram-contract-v1.ts';
import { buildLearningCardPayload } from './content/mission-factory-v1.mjs';
const baseline = '8f5f5517a2a5cf9824e76284fcd8abfa9f62525f';
// Historical preservation uses the normalization frozen at the 24F cleanup,
// not today's grader. Broadening correction must never authorize content edits.
const normalizeHistoricalAnswer = (value: string) => value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
const initialFiles = execFileSync('git', ['ls-tree', '-r', '--name-only', baseline, 'content/nodes'], {encoding:'utf8'}).trim().split('\n');
assert.equal(initialFiles.length, 50);
const catalogue = loadContentCatalog();
const normalizeFilePath = (file: string) => file.replaceAll('\\', '/');
for (const file of initialFiles) {
  const entry = catalogue.find(entry => normalizeFilePath(entry.file).endsWith(normalizeFilePath(file)));
  assert.ok(entry, `Existing node retained: ${file}`);
  const old = JSON.parse(execFileSync('git', ['show', `${baseline}:${file}`], {encoding:'utf8'}));
  const node = entry.content;
  const expected = structuredClone(old);
  // 24F permits only removal of answers already equivalent under the frozen runtime.
  for (const interaction of expected.interactions) {
    if (!interaction.solution.accepted_answers) continue;
    const seen = new Set();
    interaction.solution.accepted_answers = interaction.solution.accepted_answers.filter((answer: string) => {
      const key = normalizeHistoricalAnswer(answer);
      if (seen.has(key)) return false;
      seen.add(key); return true;
    });
  }
  for (const [field, value] of Object.entries(expected)) if (field !== 'schema_version') assert.deepEqual(node[field], value, `${file}: approved ${field} unchanged except runtime-equivalent answer deduplication`);
  assert.equal(node.schema_version, '2.0');
  assert.deepEqual(validateContent(node), []);
  assert.ok(node.key_points.length >= 3 && node.key_points.length <= 4);
  assert.deepEqual(validateContent(old), [], 'V1 legacy remains valid');
}
assert.deepEqual(catalogErrors(catalogue.map(entry => entry.content)), []);
const node = catalogue.find(({content}) => content.slug === 'regle-hors-jeu-football')?.content;
assert.ok(node, 'Deterministic approved Node fixture retained for V2 field validation');
assert.equal(node.editorial_review?.status, 'approved');
for (const key_points of [undefined, [], ['a','b'], ['a','b','c','d','e'], ['a','A!','c'], ['a',' ','c'], [node.core_idea,'b','c']]) {
  assert.ok(validateV2Fields({...node, key_points}).length);
}
for (const common_misconception of [null, '', {}, {claim:'a',correction:'A!'}, {claim:'a', correction:'b',extra:true}]) assert.ok(validateV2Fields({...node,common_misconception}).length);
assert.deepEqual(validateV2Fields({...node, common_misconception:undefined}), []);
assert.ok(validateV2Fields({...node, connections:[node.slug]}).length);
assert.ok(validateV2Fields({...node, connections:['a','a']}).length);
assert.ok(catalogErrors([{...node,connections:['missing-node']}]).length);
assert.ok(catalogErrors([node,node]).length);
for (const {content} of catalogue) {
  assert.deepEqual(validateContent(content), []);
  assert.equal(content.schema_version,'2.0');
}
console.log(`Content Model V2 PASS: ${catalogue.length} nodes; all 50 approved originals preserved except runtime-equivalent answer deduplication against ${baseline}; V1 compatibility and invalid fixtures`);

assert.deepEqual(validateV2Fields({...node,diagram:undefined}), []);
const validDiagram={type:'concept_map',nodes:['Moment du ballon','Position seule ≠ infraction','Exceptions']};
assert.deepEqual(validateV2Fields({...node,diagram:validDiagram}), []);
for(const diagram of [null,{}, {type:'timeline',nodes:['Un']}, {type:'concept_map',nodes:[]},
  {type:'concept_map',nodes:['1','2','3','4','5']}, {type:'concept_map',nodes:[' ']},
  {type:'concept_map',nodes:['x'.repeat(41)]}, {type:'concept_map',nodes:['un deux trois quatre cinq six sept']},
  {type:'concept_map',nodes:['deux\nlignes']}, {...validDiagram,secret:'PRIVATE_SENTINEL'},
  {type:'concept_map',nodes:[{label:'Un',secret:true}]}
]) assert.ok(validateV2Fields({...node,diagram}).length);
const withDiagram=catalogue.filter(({content})=>content.diagram!==undefined);
for (const {content} of withDiagram) {
  const diagram = content.diagram;
  assert.ok(isKnowledgeDiagramV1(diagram), `${content.slug}: valid public diagram shape and labels`);
  assert.deepEqual(Object.keys(diagram).sort(), ['nodes', 'type']);
  assert.equal(diagram.type, 'concept_map');
  assert.ok(diagram.nodes.length >= 1 && diagram.nodes.length <= 4);
  const fullPoints = new Set(content.key_points.map(normalizeText));
  for (const label of diagram.nodes) {
    assert.equal(typeof label, 'string');
    assert.ok(label.trim().length > 0 && label.length <= 40);
    assert.ok(label.trim().split(/\s+/u).length <= 6);
    assert.ok(!fullPoints.has(normalizeText(label)), `${content.slug}: diagram labels must not copy complete key_points`);
  }
  const payload = buildLearningCardPayload(content);
  assert.deepEqual(payload.diagram, diagram, `${content.slug}: public diagram preserves editorial labels`);
  assert.deepEqual(payload.keyPoints, content.key_points, `${content.slug}: complete key_points remain separate`);
}
const offside = catalogue.find(({content}) => content.slug === 'regle-hors-jeu-football');
assert.ok(offside, 'Historical offside Node retained');
assert.deepEqual(offside.content.diagram, validDiagram);
console.log(`PASS optional editorial diagrams: ${withDiagram.length} valid public concept maps, concise labels separate from full key_points, historical offside labels preserved`);
