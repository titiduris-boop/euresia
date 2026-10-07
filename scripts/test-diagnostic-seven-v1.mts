import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DEFAULT_DIAGNOSTIC_QUESTION_COUNT,
  selectNextDiagnosticInteractionV0,
} from '../lib/learning/diagnostic-engine-v0.ts';

assert.equal(DEFAULT_DIAGNOSTIC_QUESTION_COUNT, 7);

const candidates = Array.from({ length: 7 }, (_, index) => ({
  interactionId: `interaction-${index}`,
  knowledgeNodeId: `knowledge-${index}`,
  domainId: `domain-${index}`,
  interactionDifficulty: 3,
  domainSortOrder: index,
  preferencePosition: null,
}));

const answers = [];
for (let question = 0; question < 7; question += 1) {
  const selection = selectNextDiagnosticInteractionV0({
    candidates,
    answers,
  });
  assert.ok(selection, `Question ${question + 1} should have a candidate`);
  assert.equal(selection.targetDifficulty, 3, 'First question in a Domain targets 3/5');
  assert.ok(!answers.some(({ domainId }) => domainId === selection.domainId), 'Do not repeat a Domain before coverage');
  answers.push({
    interactionId: selection.interactionId,
    knowledgeNodeId: selection.knowledgeNodeId,
    domainId: selection.domainId,
    interactionDifficulty: 3,
    isCorrect: true,
  });
  assert.equal(new Set(answers.map(({ domainId }) => domainId)).size, question + 1);
}

assert.equal(new Set(answers.map(({ domainId }) => domainId)).size, 7);
console.log('Diagnostic seven-question coverage PASS');

const route = readFileSync(new URL('../app/api/diagnostic/start/route.ts', import.meta.url), 'utf8');
assert.match(route, /items\.find\(\(item\) => item\.status === \"pending\"\)/);
assert.match(route, /\.insert\(planned\.map/);
assert.match(route, /target_difficulty:\s*3/);
assert.match(route, /position: existingItems\.length \+ planned\.length \+ 1/);
assert.match(route, /usedDomains = new Set\(existingItems\.map/);
assert.match(route, /usedInteractions = new Set\(existingItems\.map/);
assert.match(route, /createRunError\?\.code === \"23505\"/, 'Concurrent run creation resumes the unique active run');
assert.match(route, /diagnosticItemError\?\.code === \"23505\"[\s\S]*?responseForPendingItem\(racedItems\)/, 'Concurrent plan insertion resumes the winner pending item');
console.log('Diagnostic persisted-plan reuse and batch-insert contract PASS');

const attemptsRoute = readFileSync(new URL('../app/api/attempts/route.ts', import.meta.url), 'utf8');
assert.match(attemptsRoute, /validateAnswer\(/, 'The server validates submitted answers');
assert.match(attemptsRoute, /existingContextAttempt\.is_correct/, 'Context retries keep the original authoritative answer');
assert.match(attemptsRoute, /\.eq\([\s\S]*?"user_id"[\s\S]*?user\.id/, 'Run ownership remains user-scoped');
assert.match(attemptsRoute, /missionStep\.mission_id !== missionRun\.mission_id/, 'Mission steps remain matched to the authorized run');
assert.match(attemptsRoute, /\.eq\("diagnostic_run_id", diagnosticRunId\)/, 'Diagnostic item remains scoped to its run');
console.log('Attempts server validation, idempotence, and context ownership contract PASS');
