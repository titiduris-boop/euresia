import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';
import { loadContentCatalog } from './content/catalog-v2.mjs';
import { setTimeout as delay } from 'node:timers/promises';

// Deliberately restricted to an ephemeral GitHub runner, never a hosted project.
assert.equal(process.env.GITHUB_ACTIONS, 'true');
const root = '.editorial-backups/e2e-stack';
const migration = '20261013080035_interaction_catalog_versions_v2.sql';
function command(bin, args, options = {}) {
  const result = spawnSync(bin, args, { encoding: 'utf8', maxBuffer: 30_000_000, ...options });
  if (result.status !== 0) {
    let details = String(result.stdout).slice(-14000) + '\n' + String(result.stderr).slice(-3000);
    for (const [key, value] of Object.entries(options.env ?? {})) {
      if (/KEY|TOKEN|SECRET|PASSWORD/.test(key) && value) details = details.split(value).join('[REDACTED]');
    }
    throw new Error(`${bin} ${args[0]} failed (${result.status}): ${details}`);
  }
  return result.stdout;
}
if (process.argv.includes('--configure')) {
  mkdirSync(`${root}/supabase/migrations`, { recursive: true });
  let config = readFileSync('supabase/config.toml', 'utf8');
  config = config.replace('project_id = "culture-point-g"', 'project_id = "culture-g-v2-e2e"');
  config = config.replace('site_url = "http://127.0.0.1:3000"', 'site_url = "http://localhost:3000"');
  config = config.replace('additional_redirect_urls = ["https://127.0.0.1:3000"]',
    'additional_redirect_urls = ["http://localhost:3000"]');
  config = config.replace(/\[db.seed\][\s\S]*?(?=\n\[)/, '[db.seed]\nenabled = false\nsql_paths = []\n');
  if (process.env.AUTH_ANONYMOUS_E2E === 'true') {
    config = config.replace('additional_redirect_urls = ["http://localhost:3000"]',
      'additional_redirect_urls = ["http://localhost:3000/**", "http://localhost:3001/**", "http://localhost:3002/**"]');
    config = config.replace('enable_anonymous_sign_ins = false', 'enable_anonymous_sign_ins = true')
      .replace('enable_manual_linking = false', 'enable_manual_linking = true').replace('email_sent = 2','email_sent = 100');
    config = config.replace(/(\[auth.email\][\s\S]*?)enable_confirmations = false/, '$1enable_confirmations = true');
    config += '\n[auth.email.template.email_change]\nsubject = "Vérifie ton e-mail Eurésia"\ncontent_path = "./supabase/templates/anonymous-email-change.html"\n';
    mkdirSync(`${root}/supabase/templates`, { recursive: true });
    copyFileSync('supabase/templates/anonymous-email-change.html', `${root}/supabase/templates/anonymous-email-change.html`);
  }
  writeFileSync(`${root}/supabase/config.toml`, config);
  for (const file of readdirSync('supabase/migrations')) {
    if (file.endsWith('.sql') && file !== migration && !file.includes('deduplicate_bastille'))
      copyFileSync(`supabase/migrations/${file}`, `${root}/supabase/migrations/${file}`);
  }
  process.exit(0);
}
// Capture CLI credentials without putting their values in Actions logs/artifacts.
const status = JSON.parse(command('npx', ['supabase', 'status', '--workdir', root, '-o', 'json']));
const url = status.API_URL;
assert.equal(new URL(url).hostname, '127.0.0.1');
assert.equal(new URL(url).port, '54321');
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: url,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.ANON_KEY,
  SUPABASE_SECRET_KEY: status.SERVICE_ROLE_KEY, CONTENT_VERSIONING_V2: '1', ANONYMOUS_PLAY_ENABLED: process.env.AUTH_ANONYMOUS_E2E === 'true' ? '1' : '0' };
assert.ok(env.SUPABASE_SECRET_KEY && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
writeFileSync('.env.local', Object.entries(env).filter(([k]) => ['NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY', 'CONTENT_VERSIONING_V2', 'ANONYMOUS_PLAY_ENABLED'].includes(k))
  .map(([k, v]) => `${k}=${v}`).join('\n') + '\n', { mode: 0o600 });
const admin = createClient(url, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const checked = async result => { if (result.error) throw result.error; return result.data; };
const database = 'supabase_db_culture-g-v2-e2e';
const localSql = sql => command('docker', ['exec', '-i', database, 'psql', '-U', 'postgres', '-d', 'postgres',
  '-Atq', '-v', 'ON_ERROR_STOP=1'], { input: sql });
assert.equal(localSql('select count(*) from auth.users;').trim(), '0', 'Editorial fixture cache never contains accounts');
const fixtureTables = ['domains', 'themes', 'chapters', 'knowledge_nodes', 'knowledge_node_sources',
  'interactions', 'interaction_solutions', 'missions', 'mission_steps'];
const fixtureCache = '.editorial-backups/e2e-catalog.dump';
if (existsSync(fixtureCache)) {
  localSql('truncate public.domains cascade;');
  command('docker', ['cp', fixtureCache, `${database}:/tmp/editorial-fixture.dump`]);
  // Restore parents before children, with all constraints/triggers active.
  // Supabase's postgres role intentionally cannot disable system triggers.
  for (const table of fixtureTables) command('docker', ['exec', database, 'pg_restore', '-U', 'postgres', '-d', 'postgres',
    '--data-only', '--exit-on-error', '--schema=public', `--table=${table}`, '/tmp/editorial-fixture.dump']);
  localSql('create unique index if not exists knowledge_nodes_slug_unique_idx on public.knowledge_nodes(slug);');
  console.log('Restored generated editorial fixture cache (nine tables, no accounts or auth credentials).');
} else {
command(process.execPath, ['scripts/import-all-content.mjs', '--publish-approved'], { env });
// This historical data migration requires the editorial import first. Its UUID
// is bound to the original project; substitute only the fresh fixture UUID.
// The SQL retains all its checks and preserves the legacy node/references.
const bastille = loadContentCatalog().find(({ content }) => content.slug === 'prise-bastille-14-juillet-1789').content;
const canonicalBastille = await checked(await admin.from('knowledge_nodes').select('id')
  .eq('slug', bastille.slug).eq('core_idea', bastille.core_idea).single());
assert.match(canonicalBastille.id, /^[a-f0-9-]{36}$/);
const consolidation = readFileSync('supabase/migrations/20260929111822_deduplicate_bastille_knowledge_node.sql', 'utf8')
  .replace("'60356d34-61e8-47cf-b006-ac1f020f906c'", `'${canonicalBastille.id}'`);
command('docker', ['exec', '-i', 'supabase_db_culture-g-v2-e2e', 'psql', '-U', 'postgres', '-d', 'postgres',
  '-v', 'ON_ERROR_STOP=1'], { input: consolidation });
command(process.execPath, ['scripts/sync-missions.mjs', '--sync'], { env });
command('docker', ['exec', database, 'pg_dump', '-U', 'postgres', '-d', 'postgres', '-a', '-Fc',
  ...fixtureTables.flatMap(table => ['-t', `public.${table}`]), '-f', '/tmp/editorial-fixture.dump']);
command('docker', ['cp', `${database}:/tmp/editorial-fixture.dump`, fixtureCache]);
console.log('Prepared generated editorial fixture cache; auth and player tables excluded.');
}
const interactions = await checked(await admin.from('interactions').select('*').limit(2000));
const solutions = await checked(await admin.from('interaction_solutions').select('*').limit(2000));
const catalogSlugs = new Set(loadContentCatalog().flatMap(({ content }) => content.interactions.map(i => i.slug)));
assert.equal(interactions.filter(i => catalogSlugs.has(i.slug) && i.validation_status === 'validated').length, 900);
const solutionsById = new Map(solutions.map(s => [s.interaction_id, s]));
const versions = interactions.map(i => ({ interaction_id: i.id, knowledge_node_id: i.knowledge_node_id,
  interaction_type: i.interaction_type, base_difficulty: i.base_difficulty, prompt: i.prompt,
  public_payload: i.public_payload, solution_payload: solutionsById.get(i.id).solution_payload,
  explanation: solutionsById.get(i.id).explanation }));
// Reproduce the 92 approved old questions before capturing the V1 baseline.
const decisions = JSON.parse(readFileSync('docs/editorial/CULTURE_G_V2_GRADING_DECISIONS.json', 'utf8'));
for (const record of decisions.records) {
  const row = interactions.find(i => i.slug === record.slug); assert.ok(row);
  await checked(await admin.from('interactions').update({ prompt: record.before.prompt,
    public_payload: record.before.publicPayload }).eq('id', row.id));
  await checked(await admin.from('interaction_solutions').update({ solution_payload: record.before.solutionPayload,
    explanation: record.before.explanation }).eq('interaction_id', row.id));
}
command('docker', ['exec', '-i', 'supabase_db_culture-g-v2-e2e', 'psql', '-U', 'postgres', '-d', 'postgres',
  '-v', 'ON_ERROR_STOP=1'], { input: readFileSync(`supabase/migrations/${migration}`, 'utf8') + "\nnotify pgrst, 'reload schema';\n" });
// PostgREST reload is asynchronous. Retry only missing-schema responses, never
// a failed constraint, permission check or publication operation.
for (let n = 0; ; n++) {
  const result = await admin.from('content_activation_v2').select('release_id').single();
  if (!result.error) { assert.equal(result.data.release_id, 'legacy-v1'); break; }
  if (!['PGRST204', 'PGRST205'].includes(result.error.code) || n >= 20) throw result.error;
  await delay(250);
}
await checked(await admin.rpc('stage_content_release_v2', { p_release: 'e2e-v2',
  p_manifest_sha256: decisions.catalogSha256, p_versions: versions, p_sources: [] }));
await checked(await admin.rpc('activate_content_release_v2', { p_expected: 'legacy-v1', p_target: 'e2e-v2' }));
console.log('Isolated localhost stack: 300 Git nodes / 900 validated questions; 92 V1 images captured, V2 activated. No hosted database credentials used.');
if(process.env.CULTURE_G_V3_E2E==='1'){
  const {prepareBrowserV3}=await import('./prepare-content-e2e-v3.mts');
  await prepareBrowserV3(admin,localSql);
}
