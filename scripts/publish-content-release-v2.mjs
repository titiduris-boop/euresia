// Explicit, gated publication. Default mode performs read-only checks.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';
import { loadContentCatalog } from './content/catalog-v2.mjs';

const args = process.argv.slice(2);
assert.ok(args.length <= 1 && args.every(a => ['--check', '--stage', '--activate'].includes(a)), 'Explicit publication mode required');
const mode = args[0] ?? '--check';
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const hash = value => createHash('sha256').update(value).digest('hex');
const summary = read('docs/editorial/CULTURE_G_V2_PREPARED_RELEASE.json');
assert.match(summary.privatePreparedFile, /^\.editorial-backups\/culture-g-v2-[0-9a-f]{16}-prepared\.json$/);
const plan = read(summary.privatePreparedFile);
const dry = read('docs/editorial/CULTURE_G_V2_SUPABASE_DRY_RUN.json');
const approval = read('docs/editorial/CULTURE_G_V2_HUMAN_APPROVAL.json');
const decisions = read('docs/editorial/CULTURE_G_V2_GRADING_DECISIONS.json');
const restore = read('docs/editorial/CULTURE_G_V2_RESTORE_PROOF.json');
const gates = read('docs/editorial/CULTURE_G_V2_PUBLICATION_GATES.json');
const snapshotBytes = readFileSync(dry.backup.file);
const snapshot = JSON.parse(snapshotBytes);
assert.equal(snapshot.project, 'ishxjyxupdjooiundlfq');
assert.equal(hash(snapshotBytes), plan.snapshotSha256);
assert.equal(restore.snapshotSha256, plan.snapshotSha256);
assert.ok(restore.nativeRestore && restore.exactAllRows);
assert.equal(hash(readFileSync('supabase/migrations/20261013080035_interaction_catalog_versions_v2.sql')), restore.migrationSha256);
assert.equal(hash(JSON.stringify(loadContentCatalog().map(e => e.content))), plan.catalogueSha256);
assert.ok(approval.approved && decisions.records.length === 92 && decisions.records.every(r => r.humanApproval));
assert.equal(approval.catalogSha256, plan.catalogueSha256);
assert.equal(approval.comparisonSha256, decisions.comparisonSha256);
assert.equal(hash(JSON.stringify(plan.before)), plan.beforeSha256);
assert.equal(hash(JSON.stringify(plan.after)), plan.afterSha256);
assert.equal(plan.after.length, 923);
assert.equal(gates.catalogSha256, plan.catalogueSha256);
assert.equal(gates.snapshotSha256, plan.snapshotSha256);
assert.equal(gates.isolatedBrowser.status, 'PASS');
assert.equal(gates.technicalValidationComplete, true);
assert.ok(Date.now() - Date.parse(snapshot.createdAt) < 60 * 60 * 1000, 'Refresh and restore snapshot in publication window');
const runtimePaths = ['app', 'components', 'lib', 'public', 'supabase/migrations', 'package.json', 'package-lock.json', 'next.config.ts', 'proxy.ts'];
execFileSync('git', ['diff', '--quiet', '--', ...runtimePaths]);
assert.equal(hash(execFileSync('git', ['ls-tree', '-r', 'HEAD', '--', ...runtimePaths])), gates.runtimeTreeSha256);

process.loadEnvFile('.env.local');
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, 'https://ishxjyxupdjooiundlfq.supabase.co');
assert.ok(process.env.SUPABASE_SECRET_KEY);
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const checked = result => { if (result.error) throw new Error(`${result.error.code}: ${result.error.message}`); return result.data; };
const normalize = v => ({ interaction_id: v.interaction_id, knowledge_node_id: v.knowledge_node_id,
  interaction_type: v.interaction_type, base_difficulty: Number(v.base_difficulty), prompt: v.prompt,
  public_payload: v.public_payload, solution_payload: v.solution_payload, explanation: v.explanation });
const legacy = checked(await admin.from('interaction_versions_v2').select('*').eq('release_id', 'legacy-v1').order('interaction_id').limit(1000));
assert.deepEqual(legacy.map(normalize).sort((a, b) => a.interaction_id.localeCompare(b.interaction_id)), plan.before,
  'Production V1 capture differs from reviewed snapshot; preserve concurrent editorial work');
const active = checked(await admin.from('content_activation_v2').select('release_id').single()).release_id;
assert.ok(['legacy-v1', plan.releaseId].includes(active), 'Unexpected active catalog');
if (mode === '--stage') {
  assert.equal(gates.stageAllowed, true);
  checked(await admin.rpc('stage_content_release_v2', { p_release: plan.releaseId,
    p_manifest_sha256: plan.catalogueSha256, p_versions: plan.after, p_sources: plan.sourceAdds }));
  console.log(JSON.stringify({ mode: 'STAGED_IMMUTABLE_ONLY', release: plan.releaseId, activeUnchanged: active }));
} else if (mode === '--activate') {
  assert.equal(gates.activationAllowed, true);
  assert.equal(gates.compatibleProduction.runtimeTreeSha256, gates.runtimeTreeSha256);
  assert.equal(gates.compatibleProduction.versioningFlagVerified, true);
  assert.equal(gates.compatibleProduction.legacyBackendWriteGuardVerified, true);
  checked(await admin.rpc('activate_content_release_v2', { p_expected: 'legacy-v1', p_target: plan.releaseId }));
  console.log(JSON.stringify({ mode: 'ACTIVATED_TRANSACTIONALLY', release: plan.releaseId }));
} else console.log(JSON.stringify({ mode: 'READ_ONLY_CHECK', release: plan.releaseId, active, versions: legacy.length }));
const receipt = { checkedAt: new Date().toISOString(), mode, release: plan.releaseId, snapshotSha256: plan.snapshotSha256,
  catalogSha256: plan.catalogueSha256, runtimeTreeSha256: gates.runtimeTreeSha256 };
writeFileSync('docs/editorial/CULTURE_G_V2_PUBLICATION_RECEIPT.json', JSON.stringify(receipt, null, 2) + '\n');
