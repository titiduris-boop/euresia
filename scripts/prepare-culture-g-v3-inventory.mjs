// One-time, offline identity capture. Never imports or writes hosted content.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
const sha = data => createHash('sha256').update(data).digest('hex');
const destination = 'docs/editorial/v3/INVENTAIRE_REFONTE_900.json';
assert.ok(!fs.existsSync(destination), 'Inventory already exists: do not overwrite editorial work');
const snapshotFile = process.argv[2];
assert.ok(snapshotFile, 'Provide the verified, local editorial identity snapshot');
const bytes = fs.readFileSync(snapshotFile);
assert.equal(sha(bytes), '17052f854ba76554f673835f1b055b6d4289c9cc2046746aba4c62fcbb5267f6');
const snapshot = JSON.parse(bytes);
const identities = new Map(snapshot.tables.interactions.map(i => [i.slug, i]));
const nodes = new Map(snapshot.tables.knowledge_nodes.map(n => [n.slug, n]));
const types = { QCM: 'qcm', TRUE_FALSE: 'true_false', SHORT_ANSWER: 'short_answer' };
const entries = [], files = [];
for (const file of fs.readdirSync('content/nodes', { recursive: true }).filter(f => f.endsWith('.json')).sort()) {
  const filename = path.join('content/nodes', file);
  const raw = fs.readFileSync(filename), node = JSON.parse(raw);
  files.push({ file: filename.replaceAll('\\', '/'), sha256: sha(raw.toString('utf8').replaceAll('\r\n', '\n')) });
  const identity = nodes.get(node.slug);
  assert.ok(identity, node.slug);
  for (const interaction of node.interactions) {
    const original = identities.get(interaction.slug);
    assert.ok(original, interaction.slug);
    assert.equal(original.knowledge_node_id, identity.id);
    assert.equal(original.interaction_type, types[interaction.type]);
    entries.push({ domain: node.domain, node_slug: node.slug, knowledge_node_id: identity.id,
      interaction_slug: interaction.slug, interaction_id: original.id,
      original_type: types[interaction.type], original_difficulty: interaction.difficulty,
      base: { prompt: interaction.prompt,
        public_payload: interaction.type === 'QCM' ? { options: interaction.options.map(o => ({ id: o.id, label: o.text })) } : {},
        solution_payload: interaction.type === 'TRUE_FALSE' ? { value: interaction.solution.correct } : interaction.solution,
        explanation: interaction.correction },
      proposal_file: null, status: 'A_EXAMINER' });
  }
}
assert.equal(files.length, 300); assert.equal(entries.length, 900);
assert.equal(new Set(entries.map(e => e.interaction_id)).size, 900);
fs.writeFileSync(destination, JSON.stringify({ schema_version: 'v3-inventory-1',
  status: 'EDITORIAL_DRAFT_NOT_FOR_IMPORT', source_release: 'culture-g-v2-f67f6a8af8591ee4',
  identity_snapshot_sha256: sha(bytes), identity_snapshot_date: snapshot.createdAt,
  identity_scope: 'Historical editorial UUID mapping only; not a fresh production snapshot or publication gate',
  canonical_files: files, entries }, null, 2) + '\n');
console.log('OFFLINE: 300 nodes / 900 identities captured; 0 audited; no Supabase connection');
