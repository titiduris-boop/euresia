import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { gradeShortAnswer, normalizeAnswer, validateAnswer } from "../lib/learning/answer-validation-v1.ts";
import { validateContent } from './validate-content.mjs';
import { loadContentCatalog } from './content/catalog-v2.mjs';

let checks = 0;
function check(answer: unknown, accepted: string[], correct: boolean, extras: Record<string, unknown> = {}) {
  const solution = { accepted_answers: accepted, ...extras };
  const before = structuredClone(solution);
  const verdict = gradeShortAnswer(answer, solution);
  assert.equal(verdict.isCorrect, correct, JSON.stringify({ answer, accepted }));
  assert.equal(validateAnswer("short_answer", { value: answer }, solution), correct);
  assert.deepEqual(solution, before);
  assert.deepEqual(gradeShortAnswer(answer, solution), verdict);
  if (!correct) assert.equal(verdict.canonicalAnswer, null);
  checks++;
  return verdict;
}
for (const [answer, accepted] of [
  ["Napoleon", "Napoléon"], ["París", "Paris"], ["  ÉCOLE  de\tPARIS ", "école de Paris"],
  ["Conseil d’État", "Conseil d'Etat"], ['« mitochondrie ! »', 'mitochondrie'],
  ['l equateur', "l'équateur"], ['Napo\u0301leon', 'Napoléon'],
  ['ＭＩＴＯＣＨＯＮＤＲＩＥ', 'mitochondrie'], ['ﬁlament', 'filament'],
  ['Jean-Paul', 'JEAN-PAUL'], ['mitochondrie...', 'mitochondrie'],
]) check(answer, [accepted], true);
check('centrale énergétique', ['mitochondrie', 'centrale énergétique'], true);
check('centrale énergétique', ['mitochondrie'], false); // No invented synonym.
const opt = { typo_tolerant_answers: ['mitochondrie'] };
const typo = check('mitocondrie', ['mitochondrie'], true, opt);
assert.equal(typo.match, 'typo'); assert.equal(typo.distance, 1); assert.equal(typo.canonicalAnswer, 'mitochondrie');
check('mitocondrie', ['mitochondrie'], false); // Untyped legacy answers are conservative.
check('mitocondrie', ['autre réponse'], false, opt); // Opt-in never adds an accepted variant.
check('mitochondre', ['mitochondrie'], true, opt);
check('micondre', ['mitochondrie'], false, opt);
assert.equal(check('mitocondrie', ['mitochondrie', 'mitocondrie'], true, opt).match, 'exact');
check('micondrie', ['mitochondrie'], false, opt);
check('la mitocondrie', ['la mitochondrie'], true, { typo_tolerant_answers: ['la mitochondrie'] });
check('le mitochondrie', ['la mitochondrie'], false, { typo_tolerant_answers: ['la mitochondrie'] });
check('abcdefghijklmnopqr', ['abcdefghijklmnopst'], true, { typo_tolerant_answers: ['abcdefghijklmnopst'] });
check('abcdefghx', ['abcdefgha', 'abcdefghb'], false, { typo_tolerant_answers: ['abcdefgha', 'abcdefghb'] });
for (const [answer, accepted] of [
  ['1789', '1879'], ['1788', '1789'], ['-5', '5'], ['2.5', '25'], ['2,5', '2.5'],
  ['12/03/2026', '03/12/2026'], ['5 km', '5 m'], ['MW', 'mW'], ['"MW"', '"mW"'],
  ['x2', 'x²'], ['C', 'C++'], ['E=MC2', 'E=mc2'], ['ONU', 'OVU'],
  ['kilometre', 'kilogramme'], ['kilomètre', 'millimètre'],
  ['Monet', 'Monnet'], ['Claude', 'Claudie'], ['Henri IV', 'Henri VI'],
  ['Napoleom', 'Napoléon'], ['or', 'os'], ['Paris', 'Parme'], ['abc.def', 'abc def'],
]) check(answer, [accepted], false);
// Protected kinds override even a mistaken opt-in; short words and units always stay strict.
for (const [answer, accepted, kind] of [
  ['Napoleom', 'Napoléon', 'name'], ['abcdefghijklmnopx', 'abcdefghijklmnopq', 'identifier'],
  ['mitocondrie', 'mitochondrie', 'formula'], ['ONV', 'ONU', 'acronym'],
  ['kilometree', 'kilometre', 'unit'], ['123456788', '123456789', 'number'],
  ['Paris', 'Parme', 'term'], ['kilometree', 'kilometre', 'term'],
]) check(answer, [accepted], false, { answer_kind: kind, typo_tolerant_answers: [accepted] });
check('Abc', ['abc'], false, { answer_kind: 'identifier' });
check('París', ['Paris'], true, { answer_kind: 'name' });
for (const value of ['', '   ', '!!!', null, undefined, 42, {}, []]) check(value, [''], false);
assert.equal(gradeShortAnswer('mitochondrie', { accepted_answers: [null, 42, 'mitochondrie'] }).isCorrect, true);
assert.equal(gradeShortAnswer('x', { accepted_answers: 'x' }).isCorrect, false);
check('a'.repeat(4097), ['a'.repeat(4097)], false);
check('a'.repeat(256) + 'b', ['a'.repeat(257)], false, { typo_tolerant_answers: ['a'.repeat(257)] });
assert.equal(normalizeAnswer('  À ÉCOLE\n'), 'a ecole');
assert.equal(validateAnswer('qcm', { selected_option: 'a' }, { correct_option_id: 'a' }), true);
assert.equal(validateAnswer('true_false', { value: false }, { value: false }), true);
assert.equal(validateAnswer('QCM', { selected_option: 'a' }, { correct_option_id: 'a' }), false);

// The editorial import preserves this optional private policy; existing data are unchanged.
const node = structuredClone(loadContentCatalog().map(entry => entry.content).find(n =>
  n.interactions.some((i: { type: string }) => i.type === 'SHORT_ANSWER')));
const interaction = node.interactions.find((i: { type: string }) => i.type === 'SHORT_ANSWER');
const accepted = interaction.solution.accepted_answers[0];
interaction.solution.answer_kind = 'term';
interaction.solution.typo_tolerant_answers = [accepted];
assert.deepEqual(validateContent(node), []);
for (const bad of [['unapproved'], [accepted, accepted], 'not an array', [42], [null]]) {
  interaction.solution.typo_tolerant_answers = bad;
  assert.ok(validateContent(node).some((error: string) => error.includes('typo_tolerant_answers')));
}
interaction.solution.typo_tolerant_answers = [accepted];
interaction.solution.answer_kind = 'name';
assert.ok(validateContent(node).some((error: string) => error.includes('typo_tolerant_answers')));
const importer = readFileSync('scripts/import-content.mjs', 'utf8');
const builderSource = importer.slice(importer.indexOf('function buildSolutionPayload('), importer.indexOf('\nfunction ', importer.indexOf('function buildSolutionPayload(') + 1));
const buildSolution = new Function(`${builderSource}; return buildSolutionPayload;`)();
assert.deepEqual(buildSolution({ type: 'SHORT_ANSWER', solution: { accepted_answers: ['mitochondrie'], ...opt } }), { accepted_answers: ['mitochondrie'], ...opt });
assert.deepEqual(buildSolution({ type: 'SHORT_ANSWER', solution: { accepted_answers: ['Napoléon'], answer_kind: 'name' } }), { accepted_answers: ['Napoléon'], answer_kind: 'name' });
assert.deepEqual(buildSolution({ type: 'SHORT_ANSWER', solution: { accepted_answers: ['old'] } }), { accepted_answers: ['old'] });

// All authoritative paths share this engine; no client correction or private solution import.
for (const file of ['app/api/attempts/route.ts', 'lib/daily-challenge/daily-challenge-v1.ts', 'lib/social/duels-v1.ts']) {
  const source = readFileSync(file, 'utf8');
  assert.match(source, /import \{ validateAnswer \} from "@\/lib\/learning\/answer-validation-v1"/);
  assert.doesNotMatch(source, /function normalizeAnswer|function validateAnswer/);
}
const attempts = readFileSync('app/api/attempts/route.ts', 'utf8');
assert.match(attempts, /isCorrect =\s*existingContextAttempt\.is_correct/);
const start = performance.now();
for (let i = 0; i < 1000; i++) gradeShortAnswer('mitocondrie', { accepted_answers: ['mitochondrie'], ...opt });
assert.ok(performance.now() - start < 2000, 'Bounded typo correction budget for 1,000 calls');
// Exercise real HTTP handlers against isolated memory transport, never Supabase.
const { fixture, request, tables } = await import('./test-support/session-memory.mts');
const { POST: submit } = await import('../app/api/attempts/route.ts');
function gradingFixture() {
  fixture();
  Object.assign(tables.interactions[0], { interaction_type: 'short_answer', base_difficulty: 1 });
  tables.interaction_solutions = [{ interaction_id: 'interaction-1-1', solution_payload: { accepted_answers: ['mitochondrie'], ...opt }, explanation: 'Forme attendue : mitochondrie.' }];
}
gradingFixture();
tables.mission_runs.push({ id: 'run', user_id: 'player', mission_id: 'mission-1', status: 'in_progress' });
const body = { interactionId: 'interaction-1-1', missionRunId: 'run', missionStepId: 'step-1-1', answerPayload: { value: 'mitocondrie' } };
const concurrent = await Promise.all([submit(request(body)), submit(request(body))]);
assert.ok(concurrent.every(response => response.status === 200));
const outcomes = await Promise.all(concurrent.map(response => response.json()));
assert.ok(outcomes.every(result => result.isCorrect === true));
assert.equal(tables.attempts.length, 1);
assert.equal(tables.attempts[0].answer_payload.value, 'mitocondrie', 'Raw spelling remains traceable');
const saved = structuredClone(tables.attempts);
const retry = await (await submit(request({ ...body, answerPayload: { value: 'wrong' } }))).json();
assert.equal(retry.isCorrect, true); assert.equal(retry.attemptCreated, false);
assert.deepEqual(tables.attempts, saved);
gradingFixture();
tables.diagnostic_runs = [{ id: 'diagnostic', user_id: 'player', status: 'in_progress', target_question_count: 7 }];
tables.diagnostic_items = [{ id: 'item', diagnostic_run_id: 'diagnostic', interaction_id: 'interaction-1-1', position: 1, status: 'pending' }];
const diagnosticBody = { interactionId: 'interaction-1-1', diagnosticRunId: 'diagnostic', diagnosticItemId: 'item', answerPayload: { value: 'wrong' } };
const first = await submit(request(diagnosticBody)); assert.equal(first.status, 200);
assert.equal((await first.json()).isCorrect, false);
const historical = structuredClone(tables.attempts);
const correctedRetry = await submit(request({ ...diagnosticBody, answerPayload: { value: 'mitocondrie' } }));
assert.equal(correctedRetry.status, 200); assert.equal((await correctedRetry.json()).isCorrect, false);
assert.deepEqual(tables.attempts, historical, 'Historical incorrect verdict is never recalculated');
console.log(`Short-answer V1.6 PASS: ${checks} cases, exact variants, conservative typos, protected values, immutability and shared server engine`);
