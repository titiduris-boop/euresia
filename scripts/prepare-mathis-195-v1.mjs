import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { loadContentCatalog, normalizeText, catalogErrors } from './content/catalog-v2.mjs';
import { validateContent } from './validate-content.mjs';
import { auditQuality } from './content/quality-gates-v2.mjs';
import { questionRows, answerVariants } from './content/mathis-195-review-questions-v1.mjs';

// Explicit local preparation only. No publication, imports, credentials or database calls.
assert.equal(execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).trim(), 'content/mathis-195-knowledge-v1');
assert.ok(fs.existsSync('scripts/audits/mathis-195-v1.json'), 'Capture the initial audit before preparing content');
const historic = new Set(execFileSync('git', ['ls-tree', '-r', '--name-only', 'origin/main', 'content/nodes'], { encoding: 'utf8' }).trim().split('\n'));
const entries = loadContentCatalog();
const fresh = entries.filter(e => !historic.has(path.relative(process.cwd(), e.file).replaceAll('\\', '/')));
assert.equal(historic.size, 105);
assert.equal(fresh.length, 195);
// Preparation is a one-time bootstrap. After editorial corrections, replaying
// the old question bank would silently revert reviewed QCMs and source work.
// The default command is now a read-only readiness check.
if (!process.argv.includes('--bootstrap-new-content')) {
  const failures = fresh.flatMap(({ content }) => validateContent(content));
  assert.equal(failures.length, 0, 'Manual correction required; bootstrap will not overwrite reviewed fiches');
  assert.deepEqual(catalogErrors(entries.map(e => e.content)), []);
  assert.deepEqual(auditQuality(entries.map(e => e.content)).issues.filter(i => i.severity === 'ERROR'), []);
  console.log(`Prepared ${fresh.length} pending nodes already validate: no content writes. Explicit --bootstrap-new-content required to rebuild editorial data.`);
  process.exit(0);
}
const slugify = value => normalizeText(value).replaceAll(' ', '-');
const questions = new Map(questionRows.map(row => [row[0], row]));
assert.ok(questions.size >= fresh.length, 'Question bank must cover retained new nodes');
const sentences = value => value.match(/[^.!?]+(?:[.!?]+|$)/gu)?.map(s => s.trim()).filter(Boolean) ?? [];
const prepared = fresh.map(({ file, content: original }, index) => {
  const n = structuredClone(original);
  assert.equal(n.editorial_review.status, 'pending');
  n.slug = slugify(n.slug);
  n.interactions.forEach(i => { i.slug = slugify(i.slug); });
  const row = questions.get(n.slug);
  if (!row) { assert.ok(n.interactions.some(i => i.type === 'SHORT_ANSWER' && i.solution?.accepted_answers?.length), `Missing explicit question: ${n.slug}`); return { file, originalFile: file, content: n }; }
  const [, prompt, canonical, ...rest] = row;
  const distractors = rest.slice(0, 3), kind = rest[3] ?? 'term';
  const short = n.interactions.find(i => i.type === 'SHORT_ANSWER');
  short.prompt = prompt;
  // Canonical-only acceptance by default: no inferred semantic synonym or fuzzy opt-in.
  short.solution = { accepted_answers: [canonical, ...(answerVariants[n.slug]?.answers ?? [])], answer_kind: kind };
  short.correction = `Réponse attendue : ${canonical}. ${n.explanation}`;
  const qcm = n.interactions.find(i => i.type === 'QCM');
  if (qcm.prompt.includes('l’idée centrale de cette fiche') || qcm.prompt.startsWith('Choisis la bonne réponse. ')) {
    qcm.prompt = `Choisis la bonne réponse. ${prompt}`;
    const position = index % 4;
    const options = [...distractors]; options.splice(position, 0, canonical);
    qcm.options = options.map((text, j) => ({ id: 'abcd'[j], text }));
    qcm.solution = { correct_option_id: 'abcd'[position] };
    qcm.correction = short.correction;
  }
  const vf = n.interactions.find(i => i.type === 'TRUE_FALSE');
  if (vf.correction === 'Cette affirmation correspond à un point essentiel de la fiche.') vf.correction = `Vrai. ${n.explanation}`;
  if (n.slug === 'offre-demande-travail') n.context = 'L’analyse de l’offre et de la demande de travail est un outil de base de l’économie du travail ; les institutions et les frictions réelles en précisent les limites.';
  if (n.slug === 'croissance-developpement-difference') {
    const source = n.sources.find(s => s.url.includes('/definition/c1350'));
    if (source) Object.assign(source, { title: 'PIB - Croissance', url: 'https://www.insee.fr/fr/information/2549709', accessed_at: '2026-10-10' });
  }
  if (n.key_points.some(p => normalizeText(p) === normalizeText(n.core_idea))) {
    // Reuse complementary facts from the supplied explanation, never padding with generic claims.
    const candidates = [...sentences(n.explanation), ...sentences(n.context), ...sentences(n.why_it_matters)];
    const seen = new Set([normalizeText(n.core_idea)]);
    n.key_points = candidates.filter(p => { const key = normalizeText(p); if (!key || seen.has(key)) return false; seen.add(key); return true; }).slice(0, 3);
    assert.equal(n.key_points.length, 3, `Insufficient complementary facts: ${n.slug}`);
  }
  n.editorial_review = { status: 'pending', reviewed_by: null, reviewed_at: null };
  assert.deepEqual(validateContent(n), [], n.slug);
  const target = path.join(path.dirname(file), `${n.slug}.json`);
  assert.ok(target.startsWith(path.resolve('content/nodes') + path.sep));
  assert.ok(!historic.has(path.relative(process.cwd(), target).replaceAll('\\', '/')));
  if (target !== file) assert.ok(!fs.existsSync(target), `Rename would overwrite ${target}`);
  return { file: target, originalFile: file, content: n };
});
// Validate the entire proposed batch before any write. Historical objects are never mutated.
const replacement = new Map(prepared.map(e => [e.originalFile, e.content]));
const proposed = entries.map(e => replacement.get(e.file) ?? e.content);
assert.deepEqual(catalogErrors(proposed), []);
assert.deepEqual(auditQuality(proposed).issues.filter(i => i.severity === 'ERROR'), []);
for (const e of prepared) {
  fs.writeFileSync(e.file, JSON.stringify(e.content, null, 2) + '\n');
  if (e.file !== e.originalFile) fs.unlinkSync(e.originalFile);
}
console.log(`Prepared ${prepared.length} pending nodes. Historical nodes excluded; no database writes.`);
