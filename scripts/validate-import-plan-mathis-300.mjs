import assert from 'node:assert/strict';
import { loadContentCatalog, catalogErrors } from './content/catalog-v2.mjs';
import { validateContent } from './validate-content.mjs';
import { auditQuality } from './content/quality-gates-v2.mjs';

// Offline import planning only. Does not access a database, modify files,
// grant editorial approval, or claim to simulate an actual Supabase transaction.
// The existing import-all-content.mjs --dry-run requires a configured Supabase
// connection and performs live reads; do not run it in an unauthenticated CI job.

const entries = loadContentCatalog();
const nodes = entries.map(entry => entry.content);
assert.equal(entries.length, 300, 'Expected 300 knowledge JSON files');
assert.equal(new Set(nodes.map(node => node.slug)).size, 300, 'Knowledge slugs must be unique');
const failures = entries.flatMap(({ file, content }) =>
  validateContent(content).map(message => `${file}: ${message}`)
);
failures.push(...catalogErrors(nodes).map(issue => JSON.stringify(issue)));
const quality = auditQuality(nodes);
failures.push(...quality.issues
  .filter(issue => issue.severity === 'ERROR' && !['STRUCTURE', 'CATALOG'].includes(issue.code))
  .map(issue => JSON.stringify(issue)));
if (failures.length) {
  for (const item of failures) console.error(item);
  process.exit(1);
}
const plans = [];
for (const node of nodes) {
  const interactions = node.interactions ?? [];
  assert.equal(interactions.length, 3, `${node.slug}: expected 3 interactions`);
  if (node.editorial_review?.status === 'pending') {
    // New Mathis nodes must provide each of the three interaction types.
    // Historical approved nodes may legitimately use multiple QCM, e.g. sxsw-festival.
    assert.deepEqual(interactions.map(i => i.type).sort(),
      ['QCM', 'SHORT_ANSWER', 'TRUE_FALSE'], `${node.slug}: wrong pending interaction kinds`);
  }
  for (const qcm of interactions.filter(i => i.type === 'QCM')) {
    assert.equal(qcm.options.filter(i => i.id === qcm.solution.correct_option_id).length, 1,
      `${node.slug}: invalid QCM solution mapping`);
  }
  for (const short of interactions.filter(i => i.type === 'SHORT_ANSWER')) {
    assert.ok(short.solution.accepted_answers.length >= 1,
      `${node.slug}: short-answer accepted answers missing`);
  }
  assert.ok(node.sources?.length >= 1, `${node.slug}: missing sources`);
  const state = node.editorial_review?.status;
  assert.ok(state === 'pending' || state === 'approved',
    `${node.slug}: unsupported editorial state ${state}`);
  plans.push({ slug: node.slug, status: state,
    target: state === 'approved' ? 'validated' : 'draft' });
}
const counts = {
  total: plans.length,
  validatedCandidates: plans.filter(p => p.target === 'validated').length,
  draftCandidates: plans.filter(p => p.target === 'draft').length,
  interactions: nodes.reduce((n, x) => n + x.interactions.length, 0),
  sources: nodes.reduce((n, x) => n + x.sources.length, 0)
};
assert.equal(counts.interactions, 900);
console.log('OFFLINE CONTENT IMPORT PLAN — NO DATABASE WRITES');
console.log(JSON.stringify(counts, null, 2));
console.log('PASS: content is structurally importable by state.');
console.log('NOT VERIFIED: live Supabase target state, source evidence, editorial approval, mission sync.');
