import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { loadContentCatalog, validateV2Fields, catalogErrors, normalizeText } from './content/catalog-v2.mjs';
import { validateContent } from './validate-content.mjs';
import { isKnowledgeDiagramV1 } from '../lib/learning/knowledge-diagram-contract-v1.ts';
import { buildLearningCardPayload } from './content/mission-factory-v1.mjs';
import './test-history-editorial-v2.mts';
import './test-science-editorial-v2.mts';
import './test-geography-editorial-v2.mts';
import './test-institutions-editorial-v2.mts';
import './test-arts-editorial-v2.mts';
import './test-diagnostic-catalog-editorial-v2.mts';
const baseline = '8f5f5517a2a5cf9824e76284fcd8abfa9f62525f';
// Historical preservation uses the normalization frozen at the 24F cleanup,
// not today's grader. Broadening correction must never authorize content edits.
const normalizeHistoricalAnswer = (value: string) => value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
const initialFiles = execFileSync('git', ['ls-tree', '-r', '--name-only', baseline, 'content/nodes'], {encoding:'utf8'}).trim().split('\n');
assert.equal(initialFiles.length, 50);
const catalogue = loadContentCatalog();
const normalizeFilePath = (file: string) => file.replaceAll('\\', '/');
type PromptChange = { file: string; knowledgeSlug: string; interactionSlug: string; before: string; after: string };
const manifest = JSON.parse(readFileSync(new URL('../docs/editorial/QUESTIONS_CLAIRES_HISTORICAL_PROMPTS_V1.json', import.meta.url), 'utf8'));
assert.deepEqual(Object.keys(manifest).sort(), ['baseline', 'changes', 'schemaVersion']);
assert.equal(manifest.schemaVersion, 1);
assert.equal(manifest.baseline, baseline);
assert.ok(Array.isArray(manifest.changes));
const promptChanges: PromptChange[] = manifest.changes;
const uniqueChanges = new Set<string>();
for (const change of promptChanges) {
  assert.deepEqual(Object.keys(change).sort(), ['after', 'before', 'file', 'interactionSlug', 'knowledgeSlug']);
  for (const value of Object.values(change)) assert.ok(typeof value === 'string' && value.trim().length > 0);
  assert.ok(initialFiles.includes(change.file), 'Only the 50 historical files may enter the manifest');
  const key = `${change.file}:${change.interactionSlug}`;
  assert.ok(!uniqueChanges.has(key), `Duplicate manifest entry: ${key}`);
  uniqueChanges.add(key);
  assert.notEqual(change.before, change.after, 'A manifest entry must describe an actual change');
}
// V2 human-centered editorial amendments remain explicit, reviewable, and strictly scoped.
const sportV2 = JSON.parse(readFileSync(new URL('../docs/editorial/CULTURE_G_V2_HISTORICAL_SPORT_ALLOWLIST.json', import.meta.url), 'utf8'));
const economyV2 = JSON.parse(readFileSync(new URL('../docs/editorial/CULTURE_G_V2_HISTORICAL_ECONOMY_ALLOWLIST.json', import.meta.url), 'utf8'));
const historyV2 = JSON.parse(readFileSync(new URL('../docs/editorial/CULTURE_G_V2_HISTORICAL_HISTORY_ALLOWLIST.json', import.meta.url), 'utf8'));
const scienceV2 = JSON.parse(readFileSync(new URL('../docs/editorial/CULTURE_G_V2_HISTORICAL_SCIENCE_ALLOWLIST.json', import.meta.url), 'utf8'));
const artsV2 = JSON.parse(readFileSync(new URL('../docs/editorial/CULTURE_G_V2_HISTORICAL_ARTS_ALLOWLIST.json', import.meta.url), 'utf8'));
const institutionsV2 = JSON.parse(readFileSync(new URL('../docs/editorial/CULTURE_G_V2_HISTORICAL_INSTITUTIONS_ALLOWLIST.json', import.meta.url), 'utf8'));
assert.deepEqual(Object.keys(institutionsV2).sort(), ['baseCommit','purpose','reviewDate','revisions','schemaVersion']);
assert.equal(institutionsV2.schemaVersion, 2);
assert.equal(institutionsV2.baseCommit, 'bb73a44ba84e0a91b2dee4744ebfc5d4e241c992');
assert.equal(institutionsV2.revisions.length, 6);
for (const revision of institutionsV2.revisions) {
  assert.deepEqual(Object.keys(revision).sort(), ['after','before','file','knowledgeSlug']);
  const prior = JSON.parse(execFileSync('git', ['show', `${institutionsV2.baseCommit}:${revision.file}`], {encoding:'utf8'}));
  assert.equal(revision.knowledgeSlug, prior.slug);
  assert.deepEqual(revision.before, prior.interactions);
}
const geographyV2 = JSON.parse(readFileSync(new URL('../docs/editorial/CULTURE_G_V2_HISTORICAL_GEOGRAPHY_ALLOWLIST.json', import.meta.url), 'utf8'));
assert.deepEqual(Object.keys(geographyV2).sort(), ['baseCommit','purpose','reviewDate','revisions','schemaVersion']);
assert.equal(geographyV2.schemaVersion, 2);
assert.equal(geographyV2.baseCommit, 'bb73a44ba84e0a91b2dee4744ebfc5d4e241c992');
assert.equal(geographyV2.revisions.length, 8);
for (const revision of geographyV2.revisions) {
  assert.deepEqual(Object.keys(revision).sort(), ['after','before','file','knowledgeSlug']);
  const prior = JSON.parse(execFileSync('git', ['show', `${geographyV2.baseCommit}:${revision.file}`], {encoding:'utf8'}));
  assert.equal(revision.knowledgeSlug, prior.slug);
  assert.deepEqual(revision.before, prior.interactions);
}
assert.deepEqual(Object.keys(artsV2).sort(), ['baseCommit', 'purpose', 'reviewDate', 'revisions', 'schemaVersion']);
assert.equal(artsV2.schemaVersion, 2);
assert.equal(artsV2.baseCommit, 'f8b0511853d116111e49798ee729f83aa075cd1e');
assert.equal(artsV2.revisions.length, 8, 'All eight protected Arts cards must be explicitly revised');
for (const revision of artsV2.revisions) {
  assert.deepEqual(Object.keys(revision).sort(), ['after', 'before', 'file', 'knowledgeSlug']);
  const prior = JSON.parse(execFileSync('git', ['show', `${artsV2.baseCommit}:${revision.file}`], {encoding: 'utf8'}));
  assert.equal(revision.knowledgeSlug, prior.slug);
  assert.deepEqual(revision.before, prior.interactions, 'Arts baseline must match frozen pre-rewrite commit');
}
assert.deepEqual(Object.keys(scienceV2).sort(), ['baseCommit', 'purpose', 'reviewDate', 'revisions', 'schemaVersion']);
assert.equal(scienceV2.schemaVersion, 2);
assert.equal(scienceV2.baseCommit, '02a4b8bae668368f8101467c788e4833dfacd710');
assert.equal(scienceV2.revisions.length, 8, 'All eight protected Science cards are explicitly revised');
for (const revision of scienceV2.revisions) {
  assert.deepEqual(Object.keys(revision).sort(), ['after', 'before', 'file', 'knowledgeSlug']);
  const prior = JSON.parse(execFileSync('git', ['show', `${scienceV2.baseCommit}:${revision.file}`], {encoding:'utf8'}));
  assert.equal(revision.knowledgeSlug, prior.slug);
  assert.deepEqual(revision.before, prior.interactions, 'Science before must match the exact pre-rewrite commit');
}
assert.deepEqual(Object.keys(historyV2).sort(), ['baseCommit', 'purpose', 'reviewDate', 'revisions', 'schemaVersion']);
assert.equal(historyV2.schemaVersion, 2);
assert.equal(historyV2.baseCommit, '01189076ecbaff21e1a197c06ccd9f74395d4d6a');
assert.equal(historyV2.revisions.length, 8, 'All eight protected History cards are explicitly revised');
for (const revision of historyV2.revisions) {
  assert.deepEqual(Object.keys(revision).sort(), ['after', 'before', 'file', 'knowledgeSlug']);
  const prior = JSON.parse(execFileSync('git', ['show', `${historyV2.baseCommit}:${revision.file}`], {encoding:'utf8'}));
  assert.equal(revision.knowledgeSlug, prior.slug);
  assert.deepEqual(revision.before, prior.interactions, 'History before must match the exact pre-rewrite commit');
}
assert.equal(sportV2.schemaVersion, 2);
assert.equal(economyV2.schemaVersion, 2);
assert.equal(economyV2.baseCommit, 'b5480c98f9df1241687cdd627b525c16a4602f2c');
assert.equal(economyV2.revisions.length, 6, 'Six historical Economy cards are explicitly revised');
assert.equal(sportV2.baseCommit, 'b5480c98f9df1241687cdd627b525c16a4602f2c');
assert.equal(sportV2.revisions.length, 6, 'Six historical Sport cards are explicitly revised in this first pass');
type HistoricalV2Interaction = {
  slug: string;
  options?: { id: string; text: string }[];
  solution?: Record<string, unknown>;
  [key: string]: unknown;
};
type HistoricalV2Amendment = {
  file: string;
  knowledgeSlug: string;
  before: HistoricalV2Interaction[];
  after: HistoricalV2Interaction[];
};
const historicalV2ByFile = new Map<string, HistoricalV2Amendment>();
for (const [prefix, revisions] of [
  ['content/nodes/sport/', sportV2.revisions],
  ['content/nodes/economie/', economyV2.revisions],
  ['content/nodes/histoire/', historyV2.revisions],
  ['content/nodes/sciences/', scienceV2.revisions],
  ['content/nodes/arts-culture/', artsV2.revisions],
  ['content/nodes/geographie/', geographyV2.revisions],
  ['content/nodes/politique-institutions/', institutionsV2.revisions],
] as const) {
  for (const revision of revisions) {
    assert.ok(initialFiles.includes(revision.file), 'V2 amendments apply only to historically protected files');
    assert.ok(revision.file.startsWith(prefix), 'Historical V2 manifest must match its domain');
    assert.ok(!historicalV2ByFile.has(revision.file), 'No duplicate V2 historical revisions');
    assert.equal(revision.before.length, 3);
    assert.equal(revision.after.length, 3);
    historicalV2ByFile.set(revision.file, revision);
  }
}
const historicalV2Invariant = (source: HistoricalV2Interaction) => {
  const copy: Record<string, unknown> = structuredClone(source);
  delete copy.prompt;
  delete copy.correction;
  delete copy.options;
  if (copy.solution && typeof copy.solution === 'object') {
    const solution = copy.solution as Record<string, unknown>;
    delete solution.accepted_answers;
  }
  return copy;
};
const assertHistoricalFields = (actual: Record<string, unknown>, expected: Record<string, unknown>, file: string) => {
  for (const [field, value] of Object.entries(expected)) if (field !== 'schema_version') {
    assert.deepEqual(actual[field], value, `${file}: historical ${field} preserved except frozen answer deduplication and explicitly manifested prompts`);
  }
};
for (const file of initialFiles) {
  const entry = catalogue.find(entry => normalizeFilePath(entry.file).endsWith(normalizeFilePath(file)));
  assert.ok(entry, `Existing node retained: ${file}`);
  const old = JSON.parse(execFileSync('git', ['show', `${baseline}:${file}`], {encoding:'utf8'}));
  const node = entry.content;
  const expected = structuredClone(old);
  for (const change of promptChanges.filter(change => change.file === file)) {
    assert.equal(change.knowledgeSlug, old.slug, `${file}: historical Knowledge Node slug`);
    const interaction = expected.interactions.find((interaction: { slug: string }) => interaction.slug === change.interactionSlug);
    assert.ok(interaction, `${file}: historical interaction retained`);
    assert.equal(change.before, interaction.prompt, `${file}: exact historical prompt, not normalized`);
    const current = node.interactions.find((interaction: { slug: string }) => interaction.slug === change.interactionSlug);
    assert.ok(current);
    const sportV2Interaction = historicalV2ByFile.get(file)?.after.find((item: { slug: string }) => item.slug === change.interactionSlug);
    assert.equal(current.prompt, sportV2Interaction?.prompt ?? change.after,
      `${file}: latest explicitly manifested prompt`);
    interaction.prompt = change.after;
  }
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
  // Apply only explicitly manifested post-V1 editorial edits; all other historical
  // content remains bit-for-bit equivalent to the protected baseline.
  const sportRevision = historicalV2ByFile.get(file);
  if (sportRevision) {
    assert.equal(sportRevision.knowledgeSlug, old.slug);
    assert.deepEqual(sportRevision.before, expected.interactions,
      `${file}: V2 before must equal the V1-approved, historically frozen state`);
    for (let index = 0; index < expected.interactions.length; index++) {
      const prior = sportRevision.before[index];
      const next = sportRevision.after[index];
      assert.deepEqual(historicalV2Invariant(next), historicalV2Invariant(prior),
        `${file}: no type, slug, difficulty or grading truth change is authorized`);
      assert.deepEqual(next.options?.map((o: { id: string }) => o.id),
        prior.options?.map((o: { id: string }) => o.id),
        `${file}: QCM option IDs must remain stable`);
      assert.equal(next.slug, prior.slug);
      assert.notDeepEqual(next, prior, `${file}: amendment must change something`);
    }
    expected.interactions = structuredClone(sportRevision.after);
  }
  assertHistoricalFields(node, expected, file);
  // Mutation probes exercise the same strict comparator, including listed and unlisted prompts.
  for (const [index, interaction] of node.interactions.entries()) {
    const mutated = structuredClone(node);
    mutated.interactions[index].prompt += ' UNAUTHORIZED_CHANGE';
    assert.throws(() => assertHistoricalFields(mutated, expected, file), `${interaction.slug}: any prompt outside the exact manifest must fail`);
  }
  for (const field of ['solution', 'correction', 'slug', 'type', 'difficulty']) {
    const mutated = structuredClone(node);
    mutated.interactions[0][field] = 'UNAUTHORIZED_CHANGE';
    assert.throws(() => assertHistoricalFields(mutated, expected, file), `${file}: interaction ${field} changes must fail`);
  }
  for (const field of ['slug', 'explanation', 'sources', 'editorial_review', 'difficulty']) {
    const mutated = structuredClone(node);
    mutated[field] = 'UNAUTHORIZED_CHANGE';
    assert.throws(() => assertHistoricalFields(mutated, expected, file), `${file}: ${field} changes must fail`);
  }
  for (const [index, interaction] of node.interactions.entries()) {
    if (interaction.options) {
      const mutated = structuredClone(node);
      mutated.interactions[index].options[0].text += ' UNAUTHORIZED_CHANGE';
      assert.throws(() => assertHistoricalFields(mutated, expected, file), `${file}: options must remain protected`);
    }
    if (interaction.solution.accepted_answers) {
      const mutated = structuredClone(node);
      mutated.interactions[index].solution.accepted_answers.push('UNAUTHORIZED_CHANGE');
      assert.throws(() => assertHistoricalFields(mutated, expected, file), `${file}: accepted answers must remain protected`);
    }
  }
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
console.log(`Content Model V2 PASS: ${catalogue.length} nodes; all 50 approved originals protected against ${baseline}; ${promptChanges.length} exact manifested prompts, frozen answer deduplication, unauthorized mutation probes; V1 compatibility and invalid fixtures`);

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
