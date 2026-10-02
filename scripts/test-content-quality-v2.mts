import assert from 'node:assert/strict';
import { auditQuality, renderQualityReport, classifyAcceptedAnswers, normalizeRuntimeAnswer } from './content/quality-gates-v2.mjs';
import { loadContentCatalog } from './content/catalog-v2.mjs';
const nodes = loadContentCatalog().map(entry => entry.content);
const before = structuredClone(nodes);
const report = auditQuality(nodes);
assert.equal(report.approvedHardErrors, 0);
assert.equal(report.counts.ERROR, 0);
assert.deepEqual(auditQuality([...nodes].reverse()),report,'Input order cannot change findings');
assert.equal(renderQualityReport(report),renderQualityReport(auditQuality(nodes)));
assert.deepEqual(nodes,before,'Audit must never approve or change content');
const node = nodes[0];
function invalid(mutate: (n: typeof node) => void, code: string) {
  const broken = structuredClone(node); mutate(broken);
  assert.ok(auditQuality([broken]).issues.some(issue => issue.code === code && issue.severity === 'ERROR'), code);
}
invalid(n => { n.sources = []; },'STRUCTURE');
invalid(n => { n.key_points = ['one','two']; },'STRUCTURE');
invalid(n => { n.key_points = ['one','ONE!','three']; },'STRUCTURE');
invalid(n => { n.common_misconception = {claim:'a',correction:'a'}; },'STRUCTURE');
invalid(n => { n.connections = ['absent-target']; },'CATALOG');
invalid(n => { n.interactions.pop(); },'INTERACTION_COUNT');
invalid(n => { n.interactions[1].prompt = n.interactions[0].prompt; },'REPEATED_PROMPT');
invalid(n => { n.explanation = 'TODO'; },'PLACEHOLDER');
invalid(n => { n.sources[0].url = 'https://example.org/source'; },'SOURCE_PLACEHOLDER');
const qcmNode = nodes.find(n => n.interactions.some((i: {type:string}) => i.type === 'QCM'))!;
const qcm = structuredClone(qcmNode); const interaction = qcm.interactions.find((i: {type:string}) => i.type === 'QCM');
interaction.options[1].text = interaction.options[0].text.toUpperCase();
assert.ok(auditQuality([qcm]).issues.some(i => i.code === 'DUPLICATE_OPTIONS' && i.severity === 'ERROR'));
interaction.solution.correct_option_id = 'missing';
assert.ok(auditQuality([qcm]).issues.some(i => i.code === 'STRUCTURE'));
const pending = {...node, key_points:undefined, editorial_review:{status:'pending',reviewed_by:null,reviewed_at:null}};
assert.ok(auditQuality([pending]).issues.some(i => i.code === 'KEY_POINTS_REQUIRED'));
const twin = {...structuredClone(node), slug:'distinct-candidate', interactions:node.interactions.map((i: {slug:string}) => ({...i,slug:`other-${i.slug}`})),connections:[]};
const duplicate = auditQuality([node,twin]);
assert.equal(duplicate.issues.filter(i => i.code === 'PROBABLE_DUPLICATE').length,2);
assert.ok(duplicate.issues.filter(i => i.code === 'PROBABLE_DUPLICATE').every(i => i.severity === 'WARNING'));
const optional = {...node,common_misconception:undefined,memory_hook:undefined,connections:[]};
assert.equal(auditQuality([optional]).counts.ERROR,0);
assert.ok(auditQuality([optional]).issues.some(i => i.severity === 'INFO' && i.code === 'NO_MISCONCEPTION'));
const verbose = {...optional,key_points:['x'.repeat(241),'second point','third point']};
assert.ok(auditQuality([verbose]).issues.some(i => i.severity === 'WARNING' && i.code === 'LONG_KEY_POINT'));
console.log('Quality Gates V2 PASS: approved zero errors, invalid fixtures, probable duplicates, deterministic report, optional fields and immutability');

// Quality normalization must follow the actual correction engine, not editorial punctuation stripping.
const { readFileSync } = await import('node:fs');
const route = readFileSync(new URL('../app/api/attempts/route.ts', import.meta.url), 'utf8');
const functionSource = route.split('function normalizeAnswer(')[1].split('function validateAnswer(')[0];
const runtimeNormalize = new Function('value', functionSource.slice(functionSource.indexOf('{') + 1, functionSource.lastIndexOf('}')));
for (const answer of [" ÉQUATEUR ", "l'équateur", 'l equateur', '42,195', '42.195', 'vingt-neuf', 'vingt neuf', 'a  b', "Conseil d’État", "Conseil d'Etat"]) {
  assert.equal(normalizeRuntimeAnswer(answer), runtimeNormalize(answer));
}
assert.deepEqual(classifyAcceptedAnswers(['Équateur', 'equateur', 'EQUATEUR']).technicalDuplicates,
  [{retained:'Équateur', redundant:'equateur'}, {retained:'Équateur', redundant:'EQUATEUR'}]);
assert.deepEqual(classifyAcceptedAnswers(["l'équateur", 'l equateur']).linguisticVariants, [["l'équateur", 'l equateur']]);
assert.equal(classifyAcceptedAnswers(['42,195', '42.195']).technicalDuplicates.length, 0);
assert.equal(classifyAcceptedAnswers(['offre', "l'offre"]).technicalDuplicates.length, 0);
const answersFixture = structuredClone(node);
const short = answersFixture.interactions.find((i: {type: string}) => i.type === 'SHORT_ANSWER');
short.solution.accepted_answers = ['Équateur', 'equateur'];
assert.ok(auditQuality([answersFixture]).issues.some(i => i.code === 'REDUNDANT_ANSWERS' && i.severity === 'WARNING'));
short.solution.accepted_answers = ["l'équateur", 'l equateur'];
assert.ok(!auditQuality([answersFixture]).issues.some(i => i.code === 'REDUNDANT_ANSWERS'));
assert.ok(auditQuality([answersFixture]).issues.some(i => i.code === 'ACCEPTED_LINGUISTIC_VARIANTS' && i.severity === 'INFO'));
console.log('Runtime normalization parity and technical/linguistic distinction PASS');
