import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { loadContentCatalog, validateV2Fields, catalogErrors } from './content/catalog-v2.mjs';
import { validateContent } from './validate-content.mjs';
const baseline = '8f5f5517a2a5cf9824e76284fcd8abfa9f62525f';
const initialFiles = execFileSync('git', ['ls-tree', '-r', '--name-only', baseline, 'content/nodes'], {encoding:'utf8'}).trim().split('\n');
assert.equal(initialFiles.length, 50);
const catalogue = loadContentCatalog();
for (const file of initialFiles) {
  const entry = catalogue.find(entry => entry.file.endsWith(file));
  assert.ok(entry, `Existing node retained: ${file}`);
  const old = JSON.parse(execFileSync('git', ['show', `${baseline}:${file}`], {encoding:'utf8'}));
  const node = entry.content;
  for (const [field, value] of Object.entries(old)) if (field !== 'schema_version') assert.deepEqual(node[field], value, `${file}: approved ${field} unchanged`);
  assert.equal(node.schema_version, '2.0');
  assert.deepEqual(validateContent(node), []);
  assert.ok(node.key_points.length >= 3 && node.key_points.length <= 4);
  assert.deepEqual(validateContent(old), [], 'V1 legacy remains valid');
}
assert.deepEqual(catalogErrors(catalogue.map(entry => entry.content)), []);
const node = catalogue[0].content;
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
console.log(`Content Model V2 PASS: ${catalogue.length} nodes; all 50 approved originals preserved field-for-field against ${baseline}; V1 compatibility and invalid fixtures`);
