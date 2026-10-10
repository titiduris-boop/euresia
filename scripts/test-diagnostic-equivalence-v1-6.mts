import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KNOWLEDGE_EQUIVALENCE_GROUPS as groups, createKnowledgeEquivalenceIndex, knowledgeEquivalenceKeyV1_6 as key } from '../lib/learning/knowledge-equivalence-registry-v1-6.ts';
import { excludeDiagnosticKnowledgeV1_6 as exclude, planDistinctDiagnosticQuestionsV1_6 as plan, type DistinctDiagnosticCandidateV1_6 as Candidate } from '../lib/learning/diagnostic-exclusions-v1-6.ts';
import { loadContentCatalog } from './content/catalog-v2.mjs';

assert.equal(groups.length, 3); assert.equal(groups.flatMap(g => g.members).length, 6);
const candidate = (id: string, node: string, slug: string, domain = 'science', difficulty = 3): Candidate => ({
  interactionId: id, knowledgeNodeId: node, knowledgeNodeSlug: slug, domainId: domain,
  interactionDifficulty: difficulty, domainSortOrder: 0, preferencePosition: null,
});
for (const group of groups) {
  const [old, current] = group.members;
  const oldQuestion = candidate('legacy-qcm', old.knownNodeIds[0], old.slug);
  const currentQuestion = candidate('new-short', current.knownNodeIds[0], current.slug);
  assert.equal(key(oldQuestion), key(currentQuestion));
  assert.deepEqual(exclude([oldQuestion, currentQuestion, { ...oldQuestion, interactionId: 'another-type' }], [oldQuestion]), []);
  assert.deepEqual(exclude([oldQuestion], [currentQuestion]), [], 'Equivalence is symmetric');
  assert.equal(key({ knowledgeNodeId: old.knownNodeIds[0], knowledgeNodeSlug: 'renamed-historical-node' }), key(oldQuestion));
  assert.equal(key({ knowledgeNodeId: 'imported-uuid', knowledgeNodeSlug: current.slug }), key(oldQuestion));
  const unrelated = candidate('unrelated', 'unrelated-node', 'another-concept');
  assert.deepEqual(exclude([unrelated], [oldQuestion]), [unrelated]);
}
assert.throws(() => createKnowledgeEquivalenceIndex([...groups, groups[0]]));
const overlap = structuredClone(groups);
overlap[1].members[0].slug = overlap[0].members[0].slug;
assert.throws(() => createKnowledgeEquivalenceIndex(overlap));
assert.throws(() => key({ knowledgeNodeId: groups[0].members[0].knownNodeIds[0], knowledgeNodeSlug: groups[1].members[0].slug }));
assert.throws(() => key({ knowledgeNodeId: '' }));
const term = candidate('another', 'same-node', 'different-slug');
assert.deepEqual(exclude([term], [candidate('old', 'same-node', 'old-slug')]), [], 'Node identity wins even without a group');
assert.deepEqual(exclude([term], [candidate('another', 'other-node', 'other-slug')]), [], 'Interaction identity is independently excluded');
for (const [a, b] of [
  ['inflation-hausse-generale-prix', 'inflation-pouvoir-achat'], ['hausse-taux-directeurs-credit', 'taux-directeurs-banque-centrale'],
  ['cout-opportunite-meilleure-alternative', 'avantage-comparatif'], ['article-49-alinea-3', 'motion-censure-assemblee-nationale'],
]) assert.notEqual(key({ knowledgeNodeId: a, knowledgeNodeSlug: a }), key({ knowledgeNodeId: b, knowledgeNodeSlug: b }), 'Related facts are not automatically equivalent');

const nodes = loadContentCatalog().map(e => e.content).filter(n => n.editorial_review?.status === 'approved');
const pool: Candidate[] = nodes.flatMap(n => n.interactions.filter((i: {type: string}) => i.type === 'SHORT_ANSWER')
  .map((i: {slug: string; difficulty: number}) => candidate(i.slug, `node:${n.slug}`, n.slug, n.domain, i.difficulty)));
const before = structuredClone(pool);
const initial = plan({ candidates: pool, count: 10 }); assert.equal(initial.status, 'ready'); assert.equal(initial.questions.length, 10);
assert.equal(new Set(initial.questions.map(q => q.domainId)).size, 7);
const initialRefs = initial.questions.map(q => pool.find(c => c.interactionId === q.interactionId)!);
const deep = plan({ candidates: pool, used: initialRefs, count: 30 }); assert.equal(deep.status, 'ready'); assert.equal(deep.questions.length, 30);
const all = [...initialRefs, ...deep.questions.map(q => pool.find(c => c.interactionId === q.interactionId)!)];
assert.equal(new Set(all.map(key)).size, 40); assert.equal(new Set(all.map(c => c.interactionId)).size, 40);
assert.deepEqual(plan({ candidates: [...pool].reverse(), used: initialRefs, count: 30 }), deep);
assert.deepEqual(pool, before, 'Planning never mutates catalogue or UUIDs');
assert.equal(plan({ candidates: pool.slice(0, 29), count: 30 }).status, 'insufficient_content');
assert.deepEqual(plan({ candidates: pool.slice(0, 29), count: 30 }).questions, [], 'No partial/fabricated 30-question plan');
const duplicatePool = Array.from({ length: 40 }, (_, i) => candidate(`q-${i}`, 'same-node', 'same-knowledge'));
assert.equal(plan({ candidates: duplicatePool, count: 30 }).available, 1);
assert.equal(plan({ candidates: duplicatePool, count: 30 }).status, 'insufficient_content');
assert.throws(() => plan({ candidates: pool, count: 31 }));
const actualAnswers = initialRefs.map(c => ({ ...c, isCorrect: true }));
assert.equal(plan({ candidates: pool, used: initialRefs, answers: actualAnswers, count: 30 }).status, 'ready');
const adaptive=plan({candidates:pool,used:initialRefs,answers:actualAnswers,count:30,variedDifficulty:true,uncertainty:new Map([...new Set(pool.map(c=>c.domainId))].map((domain,i)=>[domain,i?1:0]))});
assert.equal(adaptive.status,'ready');assert.equal(new Set(adaptive.questions.map(q=>q.domainId)).size,7,'Initial coverage is not mistaken for deep-stage coverage');


const beginnerPool: Candidate[] = Array.from({length:7},(_,domain)=>Array.from({length:12},(_,j)=>
  candidate(`intro-${domain}-${j}`,`intro-node-${domain}-${j}`,`intro-slug-${domain}-${j}`,
    `intro-domain-${domain}`, j%4+1))).flat();
const newcomerA=plan({candidates:beginnerPool,count:10,onboardingSeed:'newcomer-a',variedDifficulty:true});
const newcomerB=plan({candidates:beginnerPool,count:10,onboardingSeed:'newcomer-b',variedDifficulty:true});
assert.equal(newcomerA.status,'ready');assert.equal(newcomerB.status,'ready');
for(const welcome of [newcomerA,newcomerB]){
  assert.equal(welcome.questions.length,10);
  assert.equal(new Set(welcome.questions.map(q=>q.domainId)).size,7);
  assert.ok(welcome.questions.every(q=>q.targetDifficulty<=2),'New players never start on difficulty 3-5');
  assert.ok(welcome.questions.every(q=>q.selectionReason.includes('gentle_onboarding')));
  assert.equal(new Set(welcome.questions.map(q=>q.knowledgeNodeId)).size,10,'Onboarding has no repeated knowledge');
}
assert.notDeepEqual(newcomerA.questions.map(q=>q.interactionId),newcomerB.questions.map(q=>q.interactionId),
  'Different new accounts receive a different mix of easy questions');
assert.deepEqual(plan({candidates:[...beginnerPool].reverse(),count:10,onboardingSeed:'newcomer-a',variedDifficulty:true}),newcomerA,
  'Same player is deterministic even when the catalog order changes');
assert.equal(plan({candidates:beginnerPool.filter(q=>q.interactionDifficulty>2),count:10,onboardingSeed:'newcomer-a'}).status,
  'insufficient_content','Never fill onboarding with harder questions');

// Persisted interrupted stages reserve ALL questions, not only successful attempts.
const interrupted = deep.questions.slice(0, 12).map(q => pool.find(c => c.interactionId === q.interactionId)!);
const resumed = plan({ candidates: pool, used: [...initialRefs, ...interrupted], count: 18 });
assert.equal(resumed.status, 'ready');
assert.equal(new Set([...initialRefs, ...interrupted, ...resumed.questions.map(q => pool.find(c => c.interactionId === q.interactionId)!)].map(key)).size, 40);

// Execute the production server route/services using isolated persisted rows.
const { fixture, tables, state, admin } = await import('./test-support/session-memory.mts');
const { POST } = await import('../app/api/diagnostic/start/route.ts');
const { loadUserDiagnosticReservationsV1_6 } = await import('../lib/learning/diagnostic-history-exclusions-v1-6.ts');
const testAdmin = admin as unknown as Parameters<typeof loadUserDiagnosticReservationsV1_6>[0];
function serverFixture() {
  fixture();
  tables.domains = Array.from({ length: 7 }, (_, i) => ({ id: `domain-${i}`, is_active: true, sort_order: i }));
  tables.chapters = tables.domains.map((_, i) => ({ id: `chapter-${i}`, theme_id: `theme-${i}` }));
  tables.themes = tables.domains.map((_, i) => ({ id: `theme-${i}`, domain_id: `domain-${i}` }));
  tables.knowledge_nodes = tables.domains.map((_, i) => ({ id: `fresh-${i}`, slug: `fresh-${i}`, chapter_id: `chapter-${i}`, validation_status: 'validated' }));
  tables.interactions = tables.domains.map((_, i) => ({ id: `fresh-question-${i}`, knowledge_node_id: `fresh-${i}`, interaction_type: 'short_answer', base_difficulty: 4, validation_status: 'validated', prompt: 'Public question', public_payload: {} }));
  tables.diagnostic_runs = [{ id: 'historical', user_id: 'player', status: 'completed', target_question_count: 7 }, { id: 'other-run', user_id: 'other', status: 'completed' }];
  tables.diagnostic_runs.push({ id: 'active-legacy', user_id: 'player', status: 'in_progress', target_question_count: 7, analysis_kind: 'legacy_initial' });
  tables.diagnostic_items = [{ id: 'other-item', diagnostic_run_id: 'other-run', interaction_id: 'fresh-question-0', status: 'answered' }];
  groups.forEach((group, i) => {
    group.members.forEach((member, j) => {
      tables.knowledge_nodes.push({ id: member.knownNodeIds[0], slug: member.slug, chapter_id: `chapter-${i}`, validation_status: 'validated' });
      tables.interactions.push({ id: `group-${i}-${j}`, knowledge_node_id: member.knownNodeIds[0], interaction_type: j ? 'short_answer' : 'qcm', base_difficulty: 3, validation_status: 'validated', prompt: 'Historical concept', public_payload: {} });
    });
    tables.diagnostic_items.push({ id: `legacy-${i}`, diagnostic_run_id: 'historical', interaction_id: `group-${i}-0`, status: i ? 'answered' : 'skipped' });
  });
}
serverFixture();
const historyBefore = structuredClone(tables.diagnostic_items);
const response = await POST(); assert.equal(response.status, 200);
const started = await response.json(); assert.equal(started.targetQuestionCount, 7, 'No change to legacy stage size');
assert.equal(tables.diagnostic_items.filter(i => i.diagnostic_run_id === started.diagnosticRunId).length, 7);
assert.ok(tables.diagnostic_items.filter(i => i.diagnostic_run_id === started.diagnosticRunId).every(i => String(i.interaction_id).startsWith('fresh-question')));
assert.ok(tables.diagnostic_items.filter(i => i.diagnostic_run_id === started.diagnosticRunId).every(i => String(i.selection_reason).includes('knowledge-equivalence-v1.6.1')));
assert.deepEqual(tables.diagnostic_items.filter(i => i.diagnostic_run_id !== started.diagnosticRunId), historyBefore);
assert.doesNotMatch(JSON.stringify(started), /knownNodeIds|members|accepted_answers|other-run|other-item/);
const persisted = structuredClone(tables.diagnostic_items);
const retry = await (await POST()).json(); assert.equal(retry.item.id, started.item.id); assert.deepEqual(tables.diagnostic_items, persisted);
const firstItem = tables.diagnostic_items.find(i => i.id === started.item.id)!; firstItem.status = 'answered';
const next = await (await POST()).json(); assert.equal(next.item.position, 2);
assert.equal(tables.diagnostic_items.length, persisted.length);
// Metadata outage must not prevent returning an already persisted pending legacy item.
state.failTable = 'knowledge_nodes'; assert.equal((await POST()).status, 200); state.failTable = '';

serverFixture();
tables.diagnostic_items.push({ id: 'used-fresh', diagnostic_run_id: 'historical', interaction_id: 'fresh-question-0', status: 'answered' });
const beforeInsufficient = structuredClone(tables.diagnostic_items);
const insufficient = await POST(); assert.equal(insufficient.status, 409);
assert.equal((await insufficient.json()).code, 'DIAGNOSTIC_CONTENT_INSUFFICIENT');
assert.deepEqual(tables.diagnostic_items, beforeInsufficient, 'Insufficient coverage persists no partial plan');
serverFixture();
// Devalidation must not erase the fact that an old question was already reserved.
tables.knowledge_nodes.find(n => n.id === groups[0].members[0].knownNodeIds[0])!.validation_status = 'draft';
tables.interactions.find(i => i.id === 'group-0-0')!.validation_status = 'draft';
assert.equal((await POST()).status, 200);
assert.ok(tables.diagnostic_items.filter(i => !['historical', 'other-run'].includes(String(i.diagnostic_run_id))).every(i => String(i.interaction_id).startsWith('fresh-question')));
// Reconstruct many persisted rows without truncating at the Supabase page limit.
serverFixture();
for (let i = 0; i < 1001; i++) {
  tables.diagnostic_runs.push({ id: `abandoned-${i}`, user_id: 'player', status: 'abandoned' });
  tables.diagnostic_items.push({ id: `interrupted-${i}`, diagnostic_run_id: `abandoned-${i}`, interaction_id: 'fresh-question-1', status: 'pending' });
}
const reservations = await loadUserDiagnosticReservationsV1_6(testAdmin, 'player');
assert.equal(reservations.length, 4); assert.ok(reservations.some(r => r.interactionId === 'fresh-question-1'));
assert.ok(!reservations.some(r => r.interactionId === 'fresh-question-0'), 'Another player history cannot exclude this player candidates');
// Pagination of a single run's items is independent of pagination of run IDs.
for (let i = 0; i < 1001; i++) tables.diagnostic_items.push({ id: `many-items-${i}`, diagnostic_run_id: 'historical', interaction_id: 'fresh-question-2', status: 'pending' });
const manyItems = await loadUserDiagnosticReservationsV1_6(testAdmin, 'player');
assert.equal(manyItems.length, 5); assert.ok(manyItems.some(r => r.interactionId === 'fresh-question-2'));
tables.interactions = tables.interactions.filter(i => i.id !== 'group-0-0');
await assert.rejects(() => loadUserDiagnosticReservationsV1_6(testAdmin, 'player'), /Incomplete diagnostic exclusion history/);
serverFixture(); state.user = null;
assert.equal((await POST()).status, 401); assert.equal(tables.diagnostic_runs.length, 3);
const route = readFileSync('app/api/diagnostic/start/route.ts', 'utf8');
assert.match(route, /loadUserDiagnosticReservationsV1_6\(admin, user\.id\)/);
assert.match(route, /excludeDiagnosticKnowledgeV1_6/);
assert.match(route, /diagnosticItemError\?\.code === "23505"/);
console.log('PASS V1.6 equivalence registry: 3 groups/6 nodes, 10+30 distinct, legacy aliases, related facts, interrupted reservations, server ownership, pagination, fail closed, persisted resume and no partial plans');
