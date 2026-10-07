import assert from 'node:assert/strict';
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
