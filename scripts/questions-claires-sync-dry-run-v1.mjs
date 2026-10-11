// Dedicated simulation: the only remote operation implemented here is HTTP GET.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const BASE = '38c1c21cdd0252705da2ae060180fcb69cb578e5';
export const HEAD = 'b823ea059fc726acaed983bb01d6dd6f0ddbc242';
const PROJECT = 'https://ishxjyxupdjooiundlfq.supabase.co';
const HISTORICAL = 'docs/editorial/QUESTIONS_CLAIRES_HISTORICAL_PROMPTS_V1.json';
const PREFIX = 'docs/editorial/QUESTIONS_CLAIRES_SYNC_';
export const hash = (value) => createHash('sha256').update(value, 'utf8').digest('hex');
const stable = (value) => JSON.stringify(value, (_, item) => item && typeof item === 'object' && !Array.isArray(item)
  ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b))) : item);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).trim();

function blobs(commit, files) {
  const result = spawnSync('git', ['cat-file', '--batch'], {
    input: files.map((file) => `${commit}:${file}\n`).join(''), maxBuffer: 32 * 1024 * 1024,
  });
  assert.equal(result.status, 0, 'Git object read failed');
  let offset = 0;
  return files.map((file) => {
    const end = result.stdout.indexOf(10, offset);
    const header = result.stdout.subarray(offset, end).toString('utf8');
    assert.match(header, /^[a-f0-9]+ blob \d+$/, `Missing Git blob: ${file}`);
    const length = Number(header.split(' ')[2]);
    offset = end + 1;
    const parsed = JSON.parse(result.stdout.subarray(offset, offset + length).toString('utf8'));
    offset += length + 1;
    return parsed;
  });
}

export function buildCatalog(oldNodes, newNodes, files) {
  assert.equal(oldNodes.length, 300);
  assert.equal(newNodes.length, 300);
  const entries = [];
  const nodeSlugs = new Set();
  const interactionSlugs = new Set();
  newNodes.forEach((node, index) => {
    const old = oldNodes[index];
    assert.equal(node.slug, old.slug);
    assert(!nodeSlugs.has(node.slug), 'Duplicate knowledge slug');
    nodeSlugs.add(node.slug);
    assert.equal(node.interactions.length, 3);
    assert.equal(old.interactions.length, 3);
    const oldInteractions = new Map(old.interactions.map((item) => [item.slug, item]));
    assert.equal(oldInteractions.size, 3);
    const restored = structuredClone(node);
    node.interactions.forEach((interaction, position) => {
      const previous = oldInteractions.get(interaction.slug);
      assert(previous, 'Interaction slug changed');
      assert(!interactionSlugs.has(interaction.slug), 'Duplicate interaction slug');
      interactionSlugs.add(interaction.slug);
      restored.interactions[position].prompt = previous.prompt;
      entries.push({ file: files[index], knowledgeSlug: node.slug, interactionSlug: interaction.slug,
        type: interaction.type, oldPrompt: previous.prompt, newPrompt: interaction.prompt,
        oldSha256: hash(previous.prompt), newSha256: hash(interaction.prompt),
        changed: previous.prompt !== interaction.prompt, expected: interaction });
    });
    assert.deepEqual(restored, old, `Non-prompt modification: ${files[index]}`);
  });
  assert.equal(entries.length, 900);
  assert.equal(entries.filter((entry) => entry.changed).length, 635);
  return entries;
}

export function loadGitCatalog() {
  assert.equal(git('branch', '--show-current'), 'feat/questions-claires-v1');
  // Tooling commits may follow the frozen editorial commit; the audited data must not change.
  git('merge-base', '--is-ancestor', HEAD, 'HEAD');
  git('diff', '--exit-code', HEAD, 'HEAD', '--', 'content/nodes', HISTORICAL);
  assert.equal(git('rev-parse', `${HEAD}^`), BASE);
  const files = git('ls-tree', '-r', '--name-only', HEAD, 'content/nodes').split('\n').filter((file) => file.endsWith('.json'));
  assert.deepEqual(files, git('ls-tree', '-r', '--name-only', BASE, 'content/nodes').split('\n').filter((file) => file.endsWith('.json')));
  const before = blobs(BASE, files);
  const after = blobs(HEAD, files);
  const entries = buildCatalog(before, after, files);
  const [historical] = blobs(HEAD, [HISTORICAL]);
  assert.equal(historical.schemaVersion, 1);
  assert.equal(historical.changes.length, 50);
  const historicalSlugs = new Set();
  const historicalFiles = [...new Set(historical.changes.map((entry) => entry.file))];
  const historicalNodes = blobs(historical.baseline, historicalFiles);
  const historicNodes = new Map(historicalFiles.map((file, index) => [file, historicalNodes[index]]));
  for (const change of historical.changes) {
    assert(!historicalSlugs.has(change.interactionSlug));
    historicalSlugs.add(change.interactionSlug);
    const entry = entries.find((item) => item.interactionSlug === change.interactionSlug);
    assert(entry?.changed);
    assert.equal(entry.file, change.file);
    assert.equal(entry.knowledgeSlug, change.knowledgeSlug);
    assert.equal(entry.newPrompt, change.after);
    assert.equal(historicNodes.get(change.file).interactions.find((item) => item.slug === change.interactionSlug).prompt, change.before);
  }
  return entries;
}

function expectedSolution(interaction) {
  if (interaction.type === 'TRUE_FALSE') return { value: interaction.solution.correct };
  return interaction.solution;
}
function indexBy(rows, key) {
  const result = new Map();
  for (const row of rows) result.set(row[key], [...(result.get(row[key]) ?? []), row]);
  return result;
}

export function compareDatabase(entries, database) {
  const nodes = indexBy(database.knowledge_nodes, 'slug');
  const interactions = indexBy(database.interactions.filter((row) => row.slug), 'slug');
  const solutions = indexBy(database.interaction_solutions, 'interaction_id');
  return entries.map(({ expected, ...entry }) => {
    let status;
    let reason;
    const candidates = interactions.get(entry.interactionSlug) ?? [];
    const knowledge = nodes.get(entry.knowledgeSlug) ?? [];
    const row = candidates[0];
    const solution = row && solutions.get(row.id);
    if (candidates.length > 1 || knowledge.length > 1 || solution?.length > 1) {
      status = 'DUPLICATE'; reason = 'Slug or solution correspondence is ambiguous';
    } else if (!row || !knowledge.length) {
      status = 'MISSING'; reason = 'Canonical knowledge or interaction is absent';
    } else if (row.knowledge_node_id !== knowledge[0].id || row.interaction_type !== entry.type.toLowerCase()
      || row.validation_status !== 'validated' || knowledge[0].validation_status !== 'validated'
      || solution?.length !== 1 || stable(solution[0].solution_payload) !== stable(expectedSolution(expected))
      || (entry.type === 'QCM' && stable(row.public_payload?.options) !== stable(expected.options.map(({ id, text }) => ({ id, label: text }))))) {
      status = 'INCOMPATIBLE'; reason = 'Knowledge link, type, status, options or solution differs';
    } else if (row.prompt === entry.newPrompt) {
      status = 'ALREADY_APPLIED';
    } else if (entry.changed && row.prompt === entry.oldPrompt) {
      status = 'READY';
    } else {
      status = 'DRIFT'; reason = 'Current prompt differs from both Git texts';
    }
    const verified = status === 'READY' || status === 'ALREADY_APPLIED';
    return { ...entry, status, ...(reason ? { reason } : {}),
      interactionId: verified ? row.id : null, knowledgeNodeId: verified ? knowledge[0].id : null,
      ...(verified ? { solutionSha256: hash(stable(solution[0].solution_payload)), currentPromptSha256: hash(row.prompt) } : {}) };
  });
}

const TABLES = {
  knowledge_nodes: { columns: 'id,slug,validation_status', order: 'id' },
  interactions: { columns: 'id,knowledge_node_id,slug,interaction_type,prompt,public_payload,validation_status', order: 'id' },
  interaction_solutions: { columns: 'interaction_id,solution_payload', order: 'interaction_id' },
};

export function createReadOnlyRequest(url, key, fetcher = fetch) {
  assert.equal(url.replace(/\/$/, ''), PROJECT, 'Unexpected Supabase project');
  assert(key, 'No local server credential available');
  return async (table, start, end) => {
    assert(Object.hasOwn(TABLES, table), 'Table outside read-only allowlist');
    assert(Number.isInteger(start) && start >= 0 && end >= start && end - start < 200, 'Invalid page range');
    const { columns, order } = TABLES[table];
    let response;
    try {
      response = await fetcher(`${PROJECT}/rest/v1/${table}?select=${encodeURIComponent(columns)}&order=${order}.asc&offset=${start}&limit=${end - start + 1}`, {
        method: 'GET', redirect: 'error', signal: AbortSignal.timeout(20000),
        headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: 'count=exact' },
      });
    } catch { throw new Error(`Read-only request failed: ${table} (network or timeout)`); }
    if (!response.ok) throw new Error(`Read-only request rejected: ${table} (HTTP ${response.status})`);
    const range = response.headers.get('content-range');
    assert.match(range ?? '', /^(?:\d+-\d+|\*)\/\d+$/, `Exact pagination count unavailable: ${table}`);
    const data = await response.json();
    const count = Number(range.split('/')[1]);
    if (data.length) assert.equal(range.split('/')[0], `${start}-${start + data.length - 1}`, `Unexpected page offset: ${table}`);
    return { data, count };
  };
}

export async function readTable(request, table, size = 200) {
  assert(Object.hasOwn(TABLES, table));
  assert(Number.isInteger(size) && size > 0 && size <= 200, 'Invalid pagination size');
  const rows = [];
  const ids = new Set();
  let total;
  do {
    const { data, count } = await request(table, rows.length, rows.length + size - 1);
    assert(Array.isArray(data) && Number.isInteger(count) && count >= 0, `Invalid page: ${table}`);
    if (total === undefined) total = count;
    assert.equal(count, total, `Pagination count changed: ${table}`);
    assert.equal(data.length, Math.min(size, total - rows.length), `Incomplete pagination: ${table}`);
    for (const row of data) {
      const id = row[TABLES[table].order];
      assert.match(id ?? '', /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, `Invalid row identifier: ${table}`);
      assert(!ids.has(id), `Repeated page row: ${table}`);
      assert(rows.length === 0 || rows.at(-1)[TABLES[table].order] < id, `Unordered page: ${table}`);
      ids.add(id); rows.push(row);
    }
  } while (rows.length < total);
  return rows;
}

export async function readDatabase(request) {
  const read = async () => Object.fromEntries(await Promise.all(Object.keys(TABLES).map(async (table) => [table, await readTable(request, table)])));
  const first = await read();
  const second = await read();
  assert.equal(stable(first), stable(second), 'Database changed between two read passes');
  return first;
}

export function summarize(rows) {
  const counts = Object.fromEntries(['READY', 'ALREADY_APPLIED', 'DRIFT', 'MISSING', 'DUPLICATE', 'INCOMPATIBLE', 'UNVERIFIED'].map((status) => [status, rows.filter((row) => row.status === status).length]));
  const associated = counts.READY + counts.ALREADY_APPLIED;
  const unchangedVerified = rows.filter((row) => !row.changed && row.status === 'ALREADY_APPLIED').length;
  return { counts, associated, unchangedVerified, alreadyAppliedChanges: rows.filter((row) => row.changed && row.status === 'ALREADY_APPLIED').length,
    verdict: associated === 900 && unchangedVerified === 265 ? 'READY_FOR_REVIEW' : 'BLOCKED' };
}

export function inventoryBlockers(entries, database) {
  const problems = [];
  const expectedSlugs = new Set(entries.map((entry) => entry.interactionSlug));
  const slugged = database.interactions.filter((row) => row.slug);
  if (slugged.length !== 900) problems.push(`Canonical slugged interaction count is ${slugged.length}, expected 900`);
  for (const row of slugged) {
    if (!expectedSlugs.has(row.slug)) problems.push(`Unexpected slugged interaction: ${row.slug}`);
  }
  return problems;
}

async function main() {
  const args = process.argv.slice(2);
  assert(args.length === 1 && ['--offline', '--read-only'].includes(args[0]), 'Use only --offline or --read-only');
  const entries = loadGitCatalog();
  let rows = entries.map(({ expected, ...entry }) => {
    assert(expected, 'Expected local correction is missing');
    return { ...entry, status: 'UNVERIFIED', interactionId: null, knowledgeNodeId: null };
  });
  let database;
  let failure;
  let inventoryProblems = [];
  if (args[0] === '--read-only') {
    try {
      try { process.loadEnvFile('.env.local'); } catch { /* Existing process environment may suffice. */ }
      const request = createReadOnlyRequest(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '', process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY);
      database = await readDatabase(request);
      rows = compareDatabase(entries, database);
      inventoryProblems = inventoryBlockers(entries, database);
    } catch (error) {
      // Only controlled diagnostics; never serialize API response bodies or credentials.
      failure = error.message.startsWith('Read-only request') ? error.message : 'Database verification failed (configuration, pagination or consistency guard)';
    }
  } else failure = 'Offline mode: database correspondence has not been verified';
  const summary = summarize(rows);
  if (inventoryProblems.length) summary.verdict = 'BLOCKED';
  const blockers = rows.filter((row) => !['READY', 'ALREADY_APPLIED', 'UNVERIFIED'].includes(row.status));
  const volumes = database ? { knowledgeNodes: database.knowledge_nodes.length, interactions: database.interactions.length,
    solutions: database.interaction_solutions.length, legacyWithoutSlug: database.interactions.filter((row) => !row.slug).length } : null;
  const manifest = { schemaVersion: 1, generatedAt: new Date().toISOString(), baseCommit: BASE, targetCommit: HEAD,
    project: 'ishxjyxupdjooiundlfq', readOnly: true, historicalChanges: 50, summary, databaseVolumes: volumes,
    failure: failure ?? null, inventoryBlockers: inventoryProblems, changes: rows.filter((row) => row.changed), unchanged: rows.filter((row) => !row.changed) };
  writeFileSync(`${PREFIX}MANIFEST_V1.json`, `${JSON.stringify(manifest, null, 2)}\n`);
  const report = `# Questions claires — simulation de synchronisation V1\n\nVerdict : **${summary.verdict}**. Ce rapport ne vaut pas autorisation de publication.\n\nBranche : feat/questions-claires-v1. Base : ${BASE}. Cible : ${HEAD}.\n\n## Volumes et correspondances\n\nGit : 300 connaissances, 900 interactions uniques ; 635 prompts modifiés, 265 conservés ; 50 modifications historiques contrôlées. Aucun autre champ JSON modifié.\n\nSupabase mesuré : ${volumes ? JSON.stringify(volumes) : 'non disponible'}. Deux lectures paginées identiques sont exigées.\n\nAssociations certaines : ${summary.associated}/900 ; READY : ${summary.counts.READY}/635 ; changements déjà appliqués : ${summary.alreadyAppliedChanges} ; inchangés vérifiés : ${summary.unchangedVerified}/265.\n\nClasses : ${JSON.stringify(summary.counts)}. ALREADY_APPLIED comprend les inchangés conformes ; leur nombre est présenté séparément.\n\nAudit antérieur fourni par le demandeur (non remesuré pour les données joueurs) : 320 connaissances physiques, 923 interactions, 900 canoniques, 23 sans slug, 923 solutions ; 538 tentatives, 246 progressions, 50 snapshots de duel, 28 snapshots quotidiens.\n\n## Blocages complets\n\n${failure ?? 'Aucun échec de lecture.'}\n${blockers.length ? blockers.map((row) => `- ${row.knowledgeSlug} / ${row.interactionSlug} : ${row.status} — ${row.reason}`).join('\n') : summary.verdict === 'BLOCKED' ? '\nLes 900 correspondances restent UNVERIFIED ; aucun UUID ni READY n’est inventé.' : '\nAucun écart détecté.'}\n\n## Protections et limites\n\nSeules knowledge_nodes, interactions et interaction_solutions sont lues, par HTTP GET sur le projet fixé, avec lots de 200 et comptes exacts. Ni RPC ni mode de publication. Les solutions ne figurent pas dans les rapports : seule leur empreinte est enregistrée pour les correspondances compatibles. Les 23 interactions sans slug sont exclues ; une quatrième interaction legacy n’invalide pas une fiche canonique.\n\nAucune lecture ni modification des tentatives, diagnostics, progressions, sessions ou missions jouées. Les prompt_snapshot de daily_challenge_questions_v1 et duel_questions, ainsi que leurs solutions, doivent rester historiques. Le stash est conservé. Deux passes identiques détectent une modification pendant la lecture sans constituer un snapshot transactionnel : les préconditions devront être revérifiées au moment d’une éventuelle écriture autorisée.\n\n## Tests\n\nVoir le compte rendu local des commandes, ajouté après exécution. Les fixtures couvrent les 635 correspondances, les prompts déjà appliqués, divergents, manquants, doublons, types/statuts/solutions incompatibles, legacy, les inchangés, le réseau et la pagination incomplète. Une erreur de lecture ou une anomalie donne un code de sortie non nul.\n\n## Plan futur — non exécuté\n\n${summary.verdict === 'BLOCKED' ? 'Publication bloquée tant que la confrontation complète n’est pas réussie.' : 'Mise à jour ciblée techniquement envisageable après revue et autorisation explicite.'}\n\nSauvegarder au préalable les UUID vérifiés, slugs, anciens prompts exacts, empreintes et updated_at dans un artefact protégé. Dans une seule transaction, reverifier les 900 correspondances, types, statuts et empreintes des solutions, verrouiller les lignes ciblées et comparer exactement chaque ancien texte avant de modifier uniquement interactions.prompt sur les lignes READY. Toute précondition manquante doit annuler intégralement la transaction. Les éventuels ALREADY_APPLIED ne doivent pas être réécrits. Vérifier les 635 nouveaux textes avant validation finale de la transaction. Préserver IDs, relations, 265 inchangés et interactions sans slug.\n\nLe trigger interactions_set_updated_at (migration historique interaction_security_foundation) actualisera updated_at lors d’une écriture : ne pas le désactiver. Retour arrière par transaction avec comparaison exacte du nouveau texte puis restauration de l’ancien, depuis la sauvegarde ; updated_at reflétera cette restauration. Ne restaurer aucun snapshot ni donnée joueur. Aucune fonction SQL persistante ni migration n’est nécessaire à cette préparation.\n`;
  const inventorySection = inventoryProblems.length ? `\n## Écarts d’inventaire\n\n${inventoryProblems.map((problem) => `- ${problem}`).join('\n')}\n` : '';
  const accurateReport = summary.counts.UNVERIFIED === 0
    ? report.replace('Les 900 correspondances restent UNVERIFIED ; aucun UUID ni READY n’est inventé.', 'La publication est bloquée par les écarts d’inventaire ci-dessous.') : report;
  writeFileSync(`${PREFIX}DRY_RUN.md`, accurateReport + inventorySection);
  console.log(JSON.stringify({ ...summary, databaseVolumes: volumes, failure: failure ?? null }));
  if (summary.verdict !== 'READY_FOR_REVIEW') process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => { console.error('BLOCKED: Git or manifest prerequisite failed; no remote operation authorized.'); process.exitCode = 1; });
}
