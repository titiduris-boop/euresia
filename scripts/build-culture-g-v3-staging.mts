// Offline only. No network, environment file, database client or active catalogue write.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { validateAnswer, gradeShortAnswer } from '../lib/learning/answer-validation-v1.ts';

const root = 'docs/editorial/v3';
export const replacements: Record<string, string> = {
  'chute-empire-romain-occident': 'colisee-spectacles-romains',
  'routes-soie-echanges': 'marco-polo-recit-voyage',
  'droits-fondamentaux-conventions': 'convention-droits-enfant-1989',
  'premier-ministre-dirige-action-gouvernement': 'organisation-internationale-travail-tripartisme',
  'entrainement-surcharge-recuperation': 'jeux-hiver-chamonix-disciplines-glace',
};
type Solution = Record<string, unknown> & {correct_option_id?: string; value?: boolean; accepted_answers?: string[]};
type Question = {prompt: string; public_payload: {options?: {id: string; label: string}[]}; solution_payload: Solution; explanation: string};
type Original = {domain: string; node_slug: string; knowledge_node_id: string; interaction_slug: string; interaction_id: string;
  original_type: string; original_difficulty: number; base: Question; proposal_file: string; status: string};
type Proposal = {domain: string; node_slug: string; interaction_slug: string; interaction_id: string; base: Question;
  proposed: Question & {type: string; difficulty: number}; category: string; status: string; risks: string[];
  sources: unknown[]; replacement?: {title: string; proposed_node_slug: string; mapping_reason: string};
  grading_examples?: {accept: string[]; reject: string[]}};
type Inventory = {source_release: string; canonical_files: {file: string; sha256: string}[]; entries: Original[]};
export const json = (v: unknown) => JSON.stringify(v, null, 2) + '\n';
export const sha = (v: string) => createHash('sha256').update(v).digest('hex');
// RFC 9562 UUIDv5; namespace is dedicated to Eurésia V3 staging identities.
export function identity(name: string) {
  const namespace = Buffer.from('6b44507118c85097ae696ca7385b78fe', 'hex');
  const bytes = createHash('sha1').update(namespace).update(name, 'utf8').digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 15) | 80; bytes[8] = (bytes[8] & 63) | 128;
  const h = bytes.toString('hex');
  return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}
const read = <T,>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T;
const lf = (file: string) => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
export function loadInputs() {
  const inventory = read<Inventory>(`${root}/INVENTAIRE_REFONTE_900.json`);
  const files = fs.readdirSync(`${root}/propositions`).filter(f => /^lot-.*\.json$/.test(f)).sort()
    .map(f => `${root}/propositions/${f}`);
  const batches = files.map(file => ({file, ...read<{source_release: string; entries: Proposal[]}>(file)}));
  const inputs = [`${root}/INVENTAIRE_REFONTE_900.json`, ...files].map(file => ({file, sha256: sha(lf(file))}));
  return {inventory, batches, inputs};
}
export function buildStaging(data = loadInputs()) {
  const {inventory, batches, inputs} = data;
  assert.equal(inventory.source_release, 'culture-g-v2-f67f6a8af8591ee4');
  assert.equal(sha(JSON.stringify(inventory.canonical_files)), '63f0419074622cc48743e4c55fe5ab8822d7653110d6fbc787a0df427291efa8');
  assert.equal(sha(JSON.stringify(inventory.entries.map(e => Object.fromEntries(Object.entries(e)
    .filter(([key]) => key !== 'proposal_file' && key !== 'status'))))),
    'c6856b60ed62d975d99d0ac215905c47eac41e9ba5d0433b8417607c0e2f1106');
  for (const seal of inventory.canonical_files) assert.equal(sha(lf(seal.file)), seal.sha256, `V2 drift: ${seal.file}`);
  assert.equal(inventory.entries.length, 900);
  const originalById = new Map(inventory.entries.map(e => [e.interaction_id, e]));
  assert.equal(originalById.size, 900);
  const proposals = batches.flatMap(b => {
    assert.equal(b.source_release, inventory.source_release);
    return b.entries.map(e => ({entry: e, file: b.file}));
  }).sort((a,b) => a.entry.interaction_id.localeCompare(b.entry.interaction_id, 'en'));
  assert.equal(proposals.length, 900);
  assert.equal(new Set(proposals.map(p => p.entry.interaction_id)).size, 900);
  const knowledge = new Map<string, {id: string; slug: string; domain: string; historical_id: string; historical_slug: string;
    replacement: boolean; proposed_title: string|null; replacement_reason: string|null}>();
  const seenPrompts = new Set<string>();
  const versions = proposals.map(({entry: e, file}) => {
    const old = originalById.get(e.interaction_id); assert.ok(old, 'Unknown historical UUID');
    for (const k of ['node_slug','interaction_slug','domain','interaction_id'] as const) assert.equal(e[k], old[k]);
    assert.deepEqual(e.base, old.base); assert.equal(file, old.proposal_file); assert.equal(e.status, old.status);
    assert.ok(['A_VALIDER','A_ARBITRER'].includes(e.status));
    const target = replacements[e.node_slug];
    if (target) {assert.equal(e.category, 'D'); assert.equal(e.replacement?.proposed_node_slug, target);}
    else {assert.notEqual(e.category, 'D'); assert.equal(e.replacement, undefined);}
    const node = {id: target ? identity(`knowledge:${target}`) : old.knowledge_node_id,
      slug: target ?? old.node_slug, domain: old.domain, historical_id: old.knowledge_node_id,
      historical_slug: old.node_slug, replacement: Boolean(target),
      proposed_title: target ? e.replacement!.title : null, replacement_reason: target ? e.replacement!.mapping_reason : null};
    if (knowledge.has(old.node_slug)) assert.deepEqual(knowledge.get(old.node_slug), node);
    knowledge.set(old.node_slug, node);
    const p = e.proposed;
    assert.ok(p.prompt.trim() && p.explanation.trim());
    assert.ok(Number.isInteger(p.difficulty) && p.difficulty >= 1 && p.difficulty <= 5);
    assert.ok(['qcm','true_false','short_answer'].includes(p.type));
    const normalized = p.prompt.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    assert.ok(!seenPrompts.has(normalized), 'Duplicate prompt'); seenPrompts.add(normalized);
    const s = p.solution_payload;
    assert.deepEqual(Object.keys(p.public_payload), p.type === 'qcm' ? ['options'] : [], 'Unexpected public field / private leak');
    if (p.type === 'qcm') {
      assert.deepEqual(Object.keys(s), ['correct_option_id']);
      const opts = p.public_payload.options; assert.ok(opts); assert.equal(opts.length, 4);
      assert.equal(new Set(opts.map(o => o.id)).size, 4);
      assert.equal(new Set(opts.map(o => o.label.trim().toLowerCase())).size, 4);
      for (const o of opts) {assert.deepEqual(Object.keys(o), ['id','label']); assert.ok(o.id && o.label.trim());
        assert.equal(validateAnswer('qcm', {selected_option: o.id}, s), o.id === s.correct_option_id);}
      assert.equal(opts.filter(o => o.id === s.correct_option_id).length, 1);
    } else if (p.type === 'true_false') {
      assert.deepEqual(Object.keys(s), ['value']); assert.equal(typeof s.value, 'boolean');
      assert.match(p.explanation, s.value ? /^Vrai\./ : /^Faux\./);
      assert.equal(validateAnswer('true_false', {value: s.value}, s), true);
      assert.equal(validateAnswer('true_false', {value: !s.value}, s), false);
    } else {
      assert.ok(Object.keys(s).every(k => ['accepted_answers','answer_kind'].includes(k)));
      assert.ok(s.accepted_answers?.length && s.accepted_answers.every(a => a.trim()));
      assert.ok(e.grading_examples?.accept.length && e.grading_examples.reject.length);
      for (const a of [...s.accepted_answers, ...e.grading_examples.accept]) assert.equal(gradeShortAnswer(a,s).isCorrect,true, e.interaction_slug + ': '+a);
      for (const a of e.grading_examples.reject) assert.equal(gradeShortAnswer(a,s).isCorrect,false, e.interaction_slug + ': '+a);
    }
    const interactionId = target ? identity(`interaction:${target}:${old.interaction_id}`) : old.interaction_id;
    return {interaction_id: interactionId, knowledge_node_id: node.id,
      slug: target ? `${target}-${p.type.replace('_','-')}-${old.interaction_id.slice(0,8)}` : old.interaction_slug,
      domain: node.domain, interaction_type: p.type, base_difficulty: p.difficulty, prompt: p.prompt,
      public_payload: p.public_payload, solution_payload: s, explanation: p.explanation,
      historical: {interaction_id: old.interaction_id, knowledge_node_id: old.knowledge_node_id, slug: old.interaction_slug},
      editorial: {file, status: e.status, risks: e.risks, sources: e.sources}};
  });
  assert.equal(knowledge.size,300); assert.equal(new Set([...knowledge.values()].map(n=>n.id)).size,300);
  assert.equal(new Set(versions.map(v=>v.interaction_id)).size,900);
  assert.equal(new Set(versions.map(v=>v.domain)).size,7);
  const nodes = [...knowledge.values()].sort((a,b)=>a.historical_slug.localeCompare(b.historical_slug,'en'));
  for(const node of nodes) assert.equal(versions.filter(v=>v.knowledge_node_id===node.id).length,3,'Three interactions per canonical slot');
  const mapping = nodes.filter(n=>n.replacement).map(n=>({...n, transfer_player_state: false,
    interactions: versions.filter(v=>v.knowledge_node_id===n.id).map(v=>({historical_id:v.historical.interaction_id,id:v.interaction_id}))}));
  assert.equal(mapping.length,5); for(const n of mapping) assert.equal(n.interactions.length,3);
  const digest = sha(json({inputs,nodes,versions}));
  const release = `culture-g-v3-${digest.slice(0,16)}`;
  const diff = versions.map(v=>{
    const old=originalById.get(v.historical.interaction_id)!;
    const before={interaction_id:old.interaction_id,knowledge_node_id:old.knowledge_node_id,slug:old.interaction_slug,
      domain:old.domain,interaction_type:old.original_type,base_difficulty:old.original_difficulty,...old.base};
    const after={interaction_id:v.interaction_id,knowledge_node_id:v.knowledge_node_id,slug:v.slug,
      domain:v.domain,interaction_type:v.interaction_type,base_difficulty:v.base_difficulty,prompt:v.prompt,
      public_payload:v.public_payload,solution_payload:v.solution_payload,explanation:v.explanation};
    const changed=Object.keys(before).filter(k=>JSON.stringify(before[k as keyof typeof before])!==JSON.stringify(after[k as keyof typeof after]));
    return {historical_slug:old.interaction_slug,subject_replaced:Boolean(replacements[old.node_slug]),changed,before,after};
  });
  const meta={schema_version:'culture-g-v3-staging-1',status:'NOT_FOR_IMPORT',release_id:release,
    source_release:inventory.source_release,sha256:digest};
  const publicVersions=versions.map(v=>({interaction_id:v.interaction_id,knowledge_node_id:v.knowledge_node_id,
    slug:v.slug,domain:v.domain,interaction_type:v.interaction_type,base_difficulty:v.base_difficulty,
    prompt:v.prompt,public_payload:v.public_payload,historical:v.historical}));
  const privateVersions=versions.map(v=>({interaction_id:v.interaction_id,solution_payload:v.solution_payload,explanation:v.explanation}));
  const summary={...meta,knowledge_count:nodes.length,interaction_count:versions.length,replacements:mapping.length,
    difficulty:[1,2,3,4,5].map(d=>versions.filter(v=>v.base_difficulty===d).length),
    changes:Object.fromEntries(Object.keys(diff[0].before).map(k=>[k,diff.filter(d=>d.changed.includes(k)).length])),
    preserved_editorial_reservations:versions.filter(v=>v.editorial.status==='A_ARBITRER').length};
  return {'manifest.json':{...summary,inputs,approval:{scope:'900 propositions accepted as-is by owner for staging preparation',
    individually_resolved_reservations:false},historical_state_transfer:false},
    'knowledge.json':{...meta,entries:nodes},'public-interactions.json':{...meta,entries:publicVersions},
    'private-solutions.json':{...meta,entries:privateVersions},
    'editorial-trace.json':{...meta,entries:versions.map(v=>({interaction_id:v.interaction_id,historical:v.historical,...v.editorial}))},
    'replacement-mapping.json':{...meta,entries:mapping},
    'diff-v2-v3.json':{...meta,entries:diff}};
}
export function writeStaging() {
  const artifacts=buildStaging(); const dir=path.resolve('artifacts/culture-g-v3');
  fs.mkdirSync(dir,{recursive:true});
  for(const [file,value] of Object.entries(artifacts)) fs.writeFileSync(path.join(dir,file),json(value));
  console.log(json(artifacts['manifest.json']));
}
if(process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) writeStaging();
