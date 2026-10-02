import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { loadContentCatalog } from './content/catalog-v2.mjs';
import { loadApprovedContent, buildFactorySteps } from './content/mission-factory-v1.mjs';
import { alphaReadiness, auditMissionDuration, pendingReview, distribution, wordCount, writeExplicitJson } from './content/alpha-hardening-v1.mjs';
const nodes = loadContentCatalog().map(e => e.content);
const before = structuredClone(nodes);
const approved = nodes.filter(n => n.editorial_review.status === 'approved');
const pending = nodes.filter(n => n.editorial_review.status === 'pending');
const report = alphaReadiness(nodes);
assert.equal(report.result, 'PASS');
assert.equal(report.catalogue, nodes.length);
assert.equal(report.approved, approved.length);
assert.equal(report.pending, pending.length);
assert.equal(report.approved + report.pending, nodes.length);
assert.ok(report.approved >= 50);
assert.equal(report.pendingTrainable, 0);
assert.equal(report.validLearningCards, approved.length);
assert.equal(report.approvedInteractions, approved.length * 3);
assert.equal(report.interactions, nodes.length * 3);
for (const node of nodes) assert.equal(node.interactions.length, 3, `${node.slug}: exactly three interactions`);
assert.deepEqual(alphaReadiness([...nodes].reverse()), report);
const review = pendingReview(nodes);
assert.equal(review.pending.length, pending.length);
assert.deepEqual(pendingReview([...nodes].reverse()), review);
const trainable = new Set(loadApprovedContent().map(e => e.content.slug));
assert.deepEqual([...trainable].sort(), approved.map(n => n.slug).sort());
for (const n of pending) {
  assert.ok(!trainable.has(n.slug));
  assert.throws(() => buildFactorySteps(n, n.interactions.map(i => ({id:i.slug,slug:i.slug}))));
  const entry = review.pending.find(p => p.slug === n.slug)!;
  assert.deepEqual(entry.interactions, n.interactions);
  assert.deepEqual(entry.sources, n.sources);
  assert.deepEqual(entry.keyPoints, n.key_points);
  assert.equal(entry.trainable, false);
}
function fails(mutate: (n: typeof nodes) => void) {
  const broken = structuredClone(nodes); mutate(broken);
  assert.equal(alphaReadiness(broken).result, 'FAIL');
}
fails(n => { n[0].sources[0].url = 'https://example.org/source'; });
fails(n => { n[0].connections = ['absent']; });
fails(n => { n.push(structuredClone(n[0])); });
fails(n => { n[0].key_points = []; });
fails(n => { n[0].interactions[0].solution.correct_option_id = 'absent'; });
fails(n => { n[0].interactions[0].type = 'UNKNOWN'; });
fails(n => { n[0].interactions[0].correction = ''; });
fails(n => {
  const approved = n.filter(node => node.editorial_review.status === 'approved');
  for (const node of approved.slice(49)) node.editorial_review = {status:'pending', reviewed_by:null, reviewed_at:null};
});
const duration = auditMissionDuration(nodes);
assert.equal(duration.rows.length, approved.length);
assert.deepEqual(duration.rows.map(n => n.slug).sort(), approved.map(n => n.slug).sort());
assert.deepEqual(auditMissionDuration([...nodes].reverse()), duration);
assert.equal(wordCount("L'idée vingt-neuf 42,195"), 3);
assert.deepEqual(distribution([4,1,3,2]), {min:1,median:2.5,p75:3,p90:4,max:4});
assert.equal(distribution([]), null);
assert.throws(() => writeExplicitJson(report, ['--json', loadContentCatalog()[0].file]), /cannot overwrite/);
for (const r of duration.rows) {
  assert.equal(r.discoveryWords, Object.values(r.words).reduce((a,b) => a + b, 0));
  assert.equal(r.interactions.length, 3);
  assert.equal(r.estimated_duration_seconds, 60);
  assert.ok(r.scenarios.FAST.totalSeconds < r.scenarios.NORMAL.totalSeconds);
  assert.ok(r.scenarios.NORMAL.totalSeconds < r.scenarios.SLOW.totalSeconds);
}
const sync = fs.readFileSync(new URL('./sync-missions.mjs', import.meta.url), 'utf8');
assert.match(sync, /estimated_duration_seconds:\s*60,/);
assert.deepEqual(nodes, before, 'Review, duration and readiness cannot mutate content');
// CLI output bytes must also be stable; hash every editorial JSON around execution.
const snapshot = () => loadContentCatalog().map(e => fs.readFileSync(e.file, 'utf8'));
const originals = snapshot();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'alpha-hardening-test-'));
for (const script of ['review-pending-content-v1.mjs','audit-mission-duration-v2.mjs','alpha-content-readiness-v1.mjs']) {
  const a = path.join(dir, script + '.a.json'), b = path.join(dir, script + '.b.json');
  execFileSync(process.execPath, ['scripts/' + script, '--json', a]);
  execFileSync(process.execPath, ['scripts/' + script, '--json', b]);
  assert.equal(fs.readFileSync(a, 'utf8'), fs.readFileSync(b, 'utf8'));
  assert.throws(() => execFileSync(process.execPath, ['scripts/' + script, '--invalid'], {stdio:'pipe'}));
}
assert.deepEqual(snapshot(), originals);
console.log('Alpha Content Hardening V1 PASS: gate blocking fixtures, pending isolation, duration arithmetic, deterministic CLI bytes, no content writes');
