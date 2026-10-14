import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gradeShortAnswer, validateAnswer } from '../lib/learning/answer-validation-v1.ts';

const root = 'docs/editorial/v3';
const read = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sha = (b: string | Buffer) => createHash('sha256').update(b).digest('hex');
const inventory = read(`${root}/INVENTAIRE_REFONTE_900.json`);
// Freeze both source bytes and the historical identity mapping independently
// of mutable coverage/status fields. Updating the inventory cannot bless drift.
assert.equal(sha(JSON.stringify(inventory.canonical_files)), '63f0419074622cc48743e4c55fe5ab8822d7653110d6fbc787a0df427291efa8');
assert.equal(sha(JSON.stringify(inventory.entries.map(({ proposal_file, status, ...e }: any) => e))),
  'c6856b60ed62d975d99d0ac215905c47eac41e9ba5d0433b8417607c0e2f1106');
assert.equal(inventory.status, 'EDITORIAL_DRAFT_NOT_FOR_IMPORT');
assert.equal(inventory.entries.length, 900);
assert.equal(inventory.canonical_files.length, 300);
for (const field of ['interaction_id', 'interaction_slug']) {
  assert.equal(new Set(inventory.entries.map((e: any) => e[field])).size, 900, field);
}
assert.equal(new Set(inventory.entries.map((e: any) => e.node_slug)).size, 300);
assert.equal(new Set(inventory.entries.map((e: any) => e.domain)).size, 7);
const index = new Map<string, any>(inventory.entries.map((e: any) => [e.interaction_slug, e]));
const typeMap: Record<string, string> = { QCM: 'qcm', TRUE_FALSE: 'true_false', SHORT_ANSWER: 'short_answer' };
for (const seal of inventory.canonical_files) {
  const bytes = fs.readFileSync(seal.file);
  assert.equal(sha(bytes.toString('utf8').replaceAll('\r\n', '\n')), seal.sha256, 'Published canonical file changed: ' + seal.file);
  const node = JSON.parse(bytes.toString());
  for (const q of node.interactions) {
    const e = index.get(q.slug);
    assert.ok(e); assert.equal(e.node_slug, node.slug); assert.equal(e.domain, node.domain);
    assert.match(e.interaction_id, /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/);
    assert.equal(e.original_type, typeMap[q.type]); assert.equal(e.original_difficulty, q.difficulty);
    assert.deepEqual(e.base, { prompt: q.prompt,
      public_payload: q.type === 'QCM' ? { options: q.options.map((o: any) => ({ id: o.id, label: o.text })) } : {},
      solution_payload: q.type === 'TRUE_FALSE' ? { value: q.solution.correct } : q.solution,
      explanation: q.correction });
  }
}
export function checkProposal(e: any, original: any) {
  assert.equal(e.interaction_id, original.interaction_id);
  assert.equal(e.interaction_slug, original.interaction_slug);
  assert.equal(e.node_slug, original.node_slug); assert.equal(e.domain, original.domain);
  assert.deepEqual(e.base, original.base, 'V2 reference drift');
  assert.ok(['A', 'B', 'C', 'D'].includes(e.category));
  assert.ok(['A_VALIDER', 'A_ARBITRER'].includes(e.status), 'No inferred human approval');
  assert.ok(e.rationale?.trim()); assert.ok(e.difficulty_rationale?.trim());
  assert.ok(Array.isArray(e.risks) && Array.isArray(e.sources));
  assert.ok(e.sources.length > 0);
  for (const s of e.sources) {
    assert.match(s.url, /^https:\/\//); assert.ok(s.claim?.trim());
    assert.ok(['PAGE_CONSULTEE', 'EXTRAIT_RECHERCHE', 'ACCES_REFUSE'].includes(s.access));
    assert.match(s.checked_at, /^\d{4}-\d{2}-\d{2}$/);
  }
  if (e.sources.every((s: any) => s.access === 'ACCES_REFUSE')) assert.equal(e.status, 'A_ARBITRER');
  if (e.category === 'D') assert.ok(e.replacement?.title?.trim() && e.replacement?.mapping_reason?.trim());
  const p = e.proposed;
  assert.ok(p && p.prompt?.trim() && p.explanation?.trim());
  assert.ok(Number.isInteger(p.difficulty) && p.difficulty >= 1 && p.difficulty <= 5);
  if (e.category === 'C') assert.ok(p.difficulty >= 3);
  assert.ok(['qcm', 'true_false', 'short_answer'].includes(p.type));
  assert.equal(e.changes.type, original.original_type !== p.type);
  assert.equal(e.changes.solution, JSON.stringify(original.base.solution_payload) !== JSON.stringify(p.solution_payload));
  assert.equal(e.changes.difficulty, original.original_difficulty !== p.difficulty);
  const s = p.solution_payload;
  if (p.type === 'qcm') {
    const options = p.public_payload.options;
    assert.equal(options.length, 4);
    assert.equal(new Set(options.map((o: any) => o.id)).size, 4);
    assert.equal(new Set(options.map((o: any) => o.label.trim().toLocaleLowerCase('fr'))).size, 4);
    assert.ok(options.every((o: any) => typeof o.label === 'string' && o.label.trim()));
    assert.equal(options.filter((o: any) => o.id === s.correct_option_id).length, 1);
    assert.ok(e.distractor_review?.trim(), 'Plausibility requires an explicit editorial review');
    for (const o of options) assert.equal(validateAnswer('qcm', { selected_option: o.id }, s), o.id === s.correct_option_id);
  } else if (p.type === 'true_false') {
    assert.equal(typeof s.value, 'boolean');
    assert.match(p.explanation, s.value ? /^Vrai\./ : /^Faux\./);
    assert.equal(validateAnswer('true_false', { value: !s.value }, s), false);
  } else {
    assert.ok(Array.isArray(s.accepted_answers) && s.accepted_answers.length > 0);
    assert.ok(e.grading_examples.accept.length && e.grading_examples.reject.length);
    for (const answer of [...s.accepted_answers, ...e.grading_examples.accept]) {
      assert.equal(gradeShortAnswer(answer, s).isCorrect, true, e.interaction_slug + ': accept ' + answer);
    }
    for (const answer of e.grading_examples.reject) {
      assert.equal(gradeShortAnswer(answer, s).isCorrect, false, e.interaction_slug + ': reject ' + answer);
    }
  }
}
const seen = new Set<string>(), prompts = new Set<string>(), counts = [0, 0, 0, 0, 0];
const proposalRoot = `${root}/propositions`;
if (fs.existsSync(proposalRoot)) for (const file of fs.readdirSync(proposalRoot).filter(f => f.endsWith('.json')).sort()) {
  const doc = read(path.join(proposalRoot, file));
  assert.equal(doc.status, 'EDITORIAL_DRAFT_NOT_FOR_IMPORT');
  for (const e of doc.entries) {
    assert.ok(!seen.has(e.interaction_slug), 'Duplicate proposal'); seen.add(e.interaction_slug);
    const original = index.get(e.interaction_slug); assert.ok(original);
    checkProposal(e, original);
    assert.equal(original.proposal_file, `${proposalRoot}/${file}`);
    assert.equal(original.status, e.status);
    const prompt = e.proposed.prompt.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    assert.ok(!prompts.has(prompt), 'Duplicate normalized prompt: ' + e.interaction_slug); prompts.add(prompt);
    counts[e.proposed.difficulty - 1]++;
    // Mutation probes: tests must reject invalid keys, missing review and drift.
    const changed = structuredClone(e); changed.interaction_id = '00000000-0000-0000-0000-000000000000';
    assert.throws(() => checkProposal(changed, original));
    const invalid = structuredClone(e); invalid.proposed.difficulty = 0;
    assert.throws(() => checkProposal(invalid, original));
    if (e.proposed.type === 'qcm') {
      const key = structuredClone(e); key.proposed.solution_payload.correct_option_id = 'absent';
      assert.throws(() => checkProposal(key, original));
    }
  }
}
for (const e of inventory.entries) {
  assert.equal(Boolean(e.proposal_file), seen.has(e.interaction_slug));
  if (!seen.has(e.interaction_slug)) assert.equal(e.status, 'A_EXAMINER');
}
if (process.argv.includes('--complete')) {
  assert.equal(seen.size, 900, 'Incomplete editorial coverage');
  for (const domain of new Set(inventory.entries.map((e: any) => e.domain))) {
    const levels = new Set<number>();
    for (const file of fs.readdirSync(proposalRoot).filter(f => f.endsWith('.json'))) {
      for (const e of read(path.join(proposalRoot, file)).entries) if (e.domain === domain) levels.add(e.proposed.difficulty);
    }
    assert.equal(levels.size, 5, `Five difficulties not represented: ${domain}`);
  }
}
console.log(JSON.stringify({ status: 'DRAFT_STRUCTURAL_CHECK_PASS', canonical: 900,
  audited: seen.size, remaining: 900 - seen.size, difficulty: counts, publishable: false }));
