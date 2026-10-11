import assert from 'node:assert/strict';
import { buildCatalog, compareDatabase, createReadOnlyRequest, hash, inventoryBlockers, readDatabase, readTable, summarize } from './questions-claires-sync-dry-run-v1.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const oldNodes = Array.from({ length: 300 }, (_, n) => ({ slug: `node-${n}`, interactions: Array.from({ length: 3 }, (_, i) => ({
  slug: `interaction-${3 * n + i}`, type: 'SHORT_ANSWER', prompt: `Ancien ${3 * n + i}`, solution: { accepted_answers: ['Réponse'] },
})) }));
const newNodes = structuredClone(oldNodes);
newNodes.forEach((node, n) => node.interactions.forEach((interaction, i) => {
  if (3 * n + i < 635) interaction.prompt = `Nouveau ${3 * n + i}`;
}));
const entries = buildCatalog(oldNodes, newNodes, oldNodes.map((node) => `${node.slug}.json`));
const fixture = {
  knowledge_nodes: oldNodes.map((node, n) => ({ id: uuid(n), slug: node.slug, validation_status: 'validated' })),
  interactions: entries.map((entry, n) => ({ id: uuid(n + 1000), slug: entry.interactionSlug, knowledge_node_id: uuid(Math.floor(n / 3)),
    interaction_type: 'short_answer', validation_status: 'validated', prompt: entry.oldPrompt })),
  interaction_solutions: entries.map((entry, n) => ({ interaction_id: uuid(n + 1000), solution_payload: entry.expected.solution })),
};
let passed = 0;
function test(name, fn) { fn(); passed++; console.log(`PASS ${name}`); }
function changedFixture(mutator) { const data = structuredClone(fixture); mutator(data); return compareDatabase(entries, data); }
test('635 exact matches and 265 unchanged', () => {
  const result = summarize(compareDatabase(entries, fixture));
  assert.equal(result.counts.READY, 635); assert.equal(result.unchangedVerified, 265); assert.equal(result.associated, 900);
  assert.equal(result.verdict, 'READY_FOR_REVIEW');
});
test('already synchronized changed prompt', () => {
  const result = summarize(changedFixture((data) => { data.interactions[0].prompt = entries[0].newPrompt; }));
  assert.equal(result.alreadyAppliedChanges, 1); assert.equal(result.counts.READY, 634);
});
for (const [name, mutate, status] of [
  ['drift', (data) => { data.interactions[0].prompt = 'Autre'; }, 'DRIFT'],
  ['missing slug', (data) => { data.interactions.shift(); }, 'MISSING'],
  ['duplicate interaction', (data) => { data.interactions.push({ ...data.interactions[0], id: uuid(9999) }); }, 'DUPLICATE'],
  ['duplicate knowledge', (data) => { data.knowledge_nodes.push({ ...data.knowledge_nodes[0], id: uuid(9999) }); }, 'DUPLICATE'],
  ['wrong type', (data) => { data.interactions[0].interaction_type = 'qcm'; }, 'INCOMPATIBLE'],
  ['wrong knowledge link', (data) => { data.interactions[0].knowledge_node_id = uuid(1); }, 'INCOMPATIBLE'],
  ['unvalidated interaction', (data) => { data.interactions[0].validation_status = 'draft'; }, 'INCOMPATIBLE'],
  ['unvalidated knowledge', (data) => { data.knowledge_nodes[0].validation_status = 'draft'; }, 'INCOMPATIBLE'],
  ['missing solution', (data) => { data.interaction_solutions.shift(); }, 'INCOMPATIBLE'],
  ['different accepted answer', (data) => { data.interaction_solutions[0].solution_payload = { accepted_answers: ['Autre'] }; }, 'INCOMPATIBLE'],
  ['unchanged drift', (data) => { data.interactions[899].prompt = 'Autre'; }, 'DRIFT'],
]) test(name, () => {
  const rows = changedFixture(mutate);
  assert(rows.some((row) => row.status === status)); assert.equal(summarize(rows).verdict, 'BLOCKED');
});
test('23 slugless legacy rows including fourth canonical interaction', () => {
  const rows = changedFixture((data) => { for (let n = 0; n < 23; n++) data.interactions.push({ id: uuid(9000 + n), slug: null, knowledge_node_id: data.knowledge_nodes[0].id }); });
  assert.equal(summarize(rows).verdict, 'READY_FOR_REVIEW');
});
test('only prompts may change', () => {
  const changed = structuredClone(newNodes); changed[0].interactions[0].solution.accepted_answers = ['Autre'];
  assert.throws(() => buildCatalog(oldNodes, changed, []), /Non-prompt/);
});
test('hash uses exact Unicode and punctuation', () => { assert.notEqual(hash('Été'), hash('Ete')); });
test('unexpected extra canonical slug blocks inventory', () => {
  assert.deepEqual(inventoryBlockers(entries, fixture), []);
  const data = structuredClone(fixture);
  data.interactions.push({ ...data.interactions[0], id: uuid(9999), slug: 'unexpected' });
  assert.equal(inventoryBlockers(entries, data).length, 2);
});
test('true false storage mapping and QCM option compatibility', () => {
  const subset = [{ ...entries[0], type: 'TRUE_FALSE', expected: { type: 'TRUE_FALSE', solution: { correct: false } } },
    { ...entries[1], type: 'QCM', expected: { type: 'QCM', solution: { correct_option_id: 'a' }, options: [{ id: 'a', text: 'A' }] } }];
  const data = structuredClone(fixture);
  data.interactions[0].interaction_type = 'true_false'; data.interaction_solutions[0].solution_payload = { value: false };
  data.interactions[1].interaction_type = 'qcm'; data.interactions[1].public_payload = { options: [{ id: 'a', label: 'A' }] };
  data.interaction_solutions[1].solution_payload = { correct_option_id: 'a' };
  assert(compareDatabase(subset, data).every((row) => row.status === 'READY'));
  data.interactions[1].public_payload.options[0].label = 'Autre';
  assert.equal(compareDatabase(subset, data)[1].status, 'INCOMPATIBLE');
});

async function asyncTest(name, fn) { await fn(); passed++; console.log(`PASS ${name}`); }
const paged = async (table, start, end) => ({ data: fixture[table].slice(start, end + 1), count: fixture[table].length });
await asyncTest('complete two-pass pagination', async () => { assert.deepEqual(await readDatabase(paged), fixture); });
await asyncTest('incomplete pagination fails', async () => {
  await assert.rejects(readTable(async () => ({ data: fixture.interactions.slice(0, 1), count: 900 }), 'interactions'), /Incomplete pagination/);
});
await asyncTest('duplicate page identifiers fail', async () => {
  await assert.rejects(readTable(async () => ({ data: [fixture.interactions[0], fixture.interactions[0]], count: 2 }), 'interactions'), /Repeated page/);
});
await asyncTest('changing count fails', async () => {
  let call = 0;
  await assert.rejects(readTable(async (table, start, end) => ({ ...(await paged(table, start, end)), count: ++call === 1 ? 900 : 901 }), 'interactions'), /count changed/);
});
await asyncTest('network failure and HTTP error fail without revealing key', async () => {
  const request = createReadOnlyRequest('https://ishxjyxupdjooiundlfq.supabase.co', 'fictional-secret', async () => { throw new Error('fictional-secret'); });
  await assert.rejects(request('interactions', 0, 199), (error) => /network/.test(error.message) && !error.message.includes('fictional-secret'));
  await assert.rejects(createReadOnlyRequest('https://ishxjyxupdjooiundlfq.supabase.co', 'test', async () => ({ ok: false, status: 403 }))('interactions', 0, 199), /HTTP 403/);
});
await asyncTest('GET-only allowlist and bounded pagination', async () => {
  const request = createReadOnlyRequest('https://ishxjyxupdjooiundlfq.supabase.co', 'test', async (url, options) => {
    assert.equal(options.method, 'GET'); assert.equal(options.redirect, 'error'); assert(url.includes('/rest/v1/interactions?select='));
    return { ok: true, headers: new Headers({ 'content-range': '0-0/1' }), json: async () => [fixture.interactions[0]] };
  });
  assert.equal((await request('interactions', 0, 199)).count, 1);
  await assert.rejects(request('rpc', 0, 199), /allowlist/);
  await assert.rejects(request('interactions', 0, 200), /range/);
  assert.throws(() => createReadOnlyRequest('https://another-project.supabase.co', 'test'), /Unexpected/);
});
await asyncTest('unknown exact count or offset fails', async () => {
  for (const range of ['0-0/*', '1-1/1']) {
    const request = createReadOnlyRequest('https://ishxjyxupdjooiundlfq.supabase.co', 'test', async () => ({ ok: true,
      headers: new Headers({ 'content-range': range }), json: async () => [fixture.interactions[0]] }));
    await assert.rejects(request('interactions', 0, 199));
  }
});
await asyncTest('different second read fails', async () => {
  let interactionsCalls = 0;
  await assert.rejects(readDatabase(async (table, start, end) => {
    const page = structuredClone(await paged(table, start, end));
    if (table === 'interactions' && ++interactionsCalls > 5 && page.data.length) page.data[0].prompt = 'Concurrent change';
    return page;
  }), /changed between/);
});
console.log(`${passed} tests passed; fictional data only; no network access.`);
