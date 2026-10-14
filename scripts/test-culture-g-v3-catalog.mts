import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gradeShortAnswer, validateAnswer } from '../lib/learning/answer-validation-v1.ts';

const root = 'docs/editorial/v3';
type Option = { id: string; label: string };
type Solution = Record<string, unknown> & { correct_option_id?: string; value?: boolean; accepted_answers?: string[] };
type Question = { prompt: string; public_payload: { options?: Option[] }; solution_payload: Solution; explanation: string };
type Original = { domain: string; node_slug: string; interaction_slug: string; interaction_id: string;
  knowledge_node_id: string; original_type: string; original_difficulty: number; base: Question;
  proposal_file: string | null; status: string };
type Source = { url: string; claim: string; access: string; checked_at: string };
type Proposal = Pick<Original, 'domain' | 'node_slug' | 'interaction_slug' | 'interaction_id' | 'base'> & {
  category: string; status: string; rationale: string; difficulty_rationale: string; risks: string[]; sources: Source[];
  replacement?: { title: string; proposed_node_slug: string; mapping_reason: string };
  proposed: Question & { difficulty: number; type: string }; changes: { type: boolean; solution: boolean; difficulty: boolean };
  distractor_review?: string; grading_examples: { accept: string[]; reject: string[] };
};
type Batch = { status: string; entries: Proposal[] };
type Canonical = { slug: string; domain: string; interactions: {
  slug: string; type: string; difficulty: number; prompt: string;
  options?: { id: string; text: string }[]; solution: Solution & { correct?: boolean }; correction: string }[] };
const read = <T,>(p: string): T => JSON.parse(fs.readFileSync(p, 'utf8')) as T;
const sha = (b: string | Buffer) => createHash('sha256').update(b).digest('hex');
const inventory = read<{status: string; canonical_files: {file: string; sha256: string}[]; entries: Original[]}>(`${root}/INVENTAIRE_REFONTE_900.json`);
// Freeze both source bytes and the historical identity mapping independently
// of mutable coverage/status fields. Updating the inventory cannot bless drift.
assert.equal(sha(JSON.stringify(inventory.canonical_files)), '63f0419074622cc48743e4c55fe5ab8822d7653110d6fbc787a0df427291efa8');
assert.equal(sha(JSON.stringify(inventory.entries.map(e => Object.fromEntries(Object.entries(e)
  .filter(([key]) => key !== 'proposal_file' && key !== 'status'))))),
  'c6856b60ed62d975d99d0ac215905c47eac41e9ba5d0433b8417607c0e2f1106');
assert.equal(inventory.status, 'EDITORIAL_DRAFT_NOT_FOR_IMPORT');
assert.equal(inventory.entries.length, 900);
assert.equal(inventory.canonical_files.length, 300);
for (const field of ['interaction_id', 'interaction_slug']) {
  assert.equal(new Set(inventory.entries.map(e => e[field as 'interaction_id' | 'interaction_slug'])).size, 900, field);
}
assert.equal(new Set(inventory.entries.map(e => e.node_slug)).size, 300);
assert.equal(new Set(inventory.entries.map(e => e.domain)).size, 7);
const index = new Map(inventory.entries.map(e => [e.interaction_slug, e]));
const typeMap: Record<string, string> = { QCM: 'qcm', TRUE_FALSE: 'true_false', SHORT_ANSWER: 'short_answer' };
for (const seal of inventory.canonical_files) {
  const bytes = fs.readFileSync(seal.file);
  assert.equal(sha(bytes.toString('utf8').replaceAll('\r\n', '\n')), seal.sha256, 'Published canonical file changed: ' + seal.file);
  const node = JSON.parse(bytes.toString()) as Canonical;
  for (const q of node.interactions) {
    const e = index.get(q.slug);
    assert.ok(e); assert.equal(e.node_slug, node.slug); assert.equal(e.domain, node.domain);
    assert.match(e.interaction_id, /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/);
    assert.equal(e.original_type, typeMap[q.type]); assert.equal(e.original_difficulty, q.difficulty);
    assert.deepEqual(e.base, { prompt: q.prompt,
      public_payload: q.type === 'QCM' ? { options: q.options?.map(o => ({ id: o.id, label: o.text })) } : {},
      solution_payload: q.type === 'TRUE_FALSE' ? { value: q.solution.correct } : q.solution,
      explanation: q.correction });
  }
}
export function checkProposal(e: Proposal, original: Original) {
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
  if (e.sources.every(s => s.access === 'ACCES_REFUSE')) assert.equal(e.status, 'A_ARBITRER');
  if (e.category === 'D') {
    assert.ok(e.replacement?.title?.trim() && e.replacement?.mapping_reason?.trim());
    assert.match(e.replacement.proposed_node_slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.notEqual(e.replacement.proposed_node_slug, original.node_slug);
    const replacementSlug = e.replacement.proposed_node_slug;
    assert.ok(!inventory.entries.some(n => n.node_slug === replacementSlug), 'Replacement duplicates canonical subject');
  }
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
    assert.ok(options);
    assert.equal(options.length, 4);
    assert.equal(new Set(options.map(o => o.id)).size, 4);
    assert.equal(new Set(options.map(o => o.label.trim().toLocaleLowerCase('fr'))).size, 4);
    assert.ok(options.every(o => typeof o.label === 'string' && o.label.trim()));
    assert.equal(options.filter(o => o.id === s.correct_option_id).length, 1);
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
const reviewed: Proposal[] = [];
const proposalRoot = `${root}/propositions`;
if (fs.existsSync(proposalRoot)) for (const file of fs.readdirSync(proposalRoot).filter(f => f.endsWith('.json')).sort()) {
  const doc = read<Batch>(path.join(proposalRoot, file));
  assert.equal(doc.status, 'EDITORIAL_DRAFT_NOT_FOR_IMPORT');
  for (const e of doc.entries) {
    assert.ok(!seen.has(e.interaction_slug), 'Duplicate proposal'); seen.add(e.interaction_slug);
    const original = index.get(e.interaction_slug); assert.ok(original);
    checkProposal(e, original);
    reviewed.push(e);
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
const accessible = fs.readdirSync(`${root}/pilote`).filter(f => f.endsWith('.json')).flatMap(file =>
  read<{ entries: { interaction_slug: string; interaction_id: string; base: Question }[] }>(`${root}/pilote/${file}`).entries);
assert.equal(accessible.length, 70);
for (const entry of accessible) {
  const original = index.get(entry.interaction_slug); assert.ok(original);
  assert.equal(entry.interaction_id, original.interaction_id);
  assert.deepEqual(entry.base, original.base, 'Initial pilot no longer matches V2');
}
const advancedSubjects = [...fs.readFileSync(`${root}/PILOTE_AVANCE_14_BROUILLON.md`, 'utf8')
  .matchAll(/^## \d+\.[^\r\n]*?`([a-z0-9-]+)`/gm)].map(m => m[1]);
assert.equal(advancedSubjects.length, 14);
const advancedCount = advancedSubjects.filter(slug => reviewed.some(e => e.node_slug === slug)).length;
const pilotCount = accessible.filter(e => seen.has(e.interaction_slug)).length;
const progress = fs.readFileSync(`${root}/PROGRESSION_REFONTE_900.md`, 'utf8');
assert.ok(progress.includes(`**${seen.size}/900 interactions examinées`), 'Coverage document stale');
assert.ok(progress.includes(`**${pilotCount}/70**`), 'Accessible pilot coverage stale');
assert.ok(progress.includes(`**${advancedCount}/14**`), 'Advanced pilot coverage stale');
for (const node of new Set(reviewed.filter(e => e.category === 'D').map(e => e.node_slug))) {
  const mapping = reviewed.filter(e => e.node_slug === node);
  assert.equal(mapping.length, inventory.entries.filter(e => e.node_slug === node).length, 'Incomplete subject replacement');
  assert.ok(mapping.every(e => e.category === 'D'), 'Mixed old and replacement knowledge');
  assert.equal(new Set(mapping.map(e => JSON.stringify(e.replacement))).size, 1, 'Inconsistent replacement mapping');
}
if (process.argv.includes('--complete')) {
  assert.equal(seen.size, 900, 'Incomplete editorial coverage');
  for (const domain of new Set(inventory.entries.map(e => e.domain))) {
    const levels = new Set<number>();
    for (const file of fs.readdirSync(proposalRoot).filter(f => f.endsWith('.json'))) {
      for (const e of read<Batch>(path.join(proposalRoot, file)).entries) if (e.domain === domain) levels.add(e.proposed.difficulty);
    }
    assert.equal(levels.size, 5, `Five difficulties not represented: ${domain}`);
  }
}
console.log(JSON.stringify({ status: 'DRAFT_STRUCTURAL_CHECK_PASS', canonical: 900,
  audited: seen.size, remaining: 900 - seen.size, difficulty: counts, publishable: false }));
