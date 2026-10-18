import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildStaging,loadInputs,json,sha,identity,replacements} from './build-culture-g-v3-staging.mts';

const input=loadInputs(), artifacts=buildStaging(input);
assert.equal(json(artifacts),json(buildStaging()),'Deterministic complete export');
const manifest=artifacts['manifest.json'];
assert.equal(manifest.status,'NOT_FOR_IMPORT');
assert.equal(manifest.interaction_count,900); assert.equal(manifest.knowledge_count,300);
assert.equal(manifest.preserved_editorial_reservations,96);
assert.deepEqual(manifest.difficulty,[78,329,388,97,8]);
const publicRows=artifacts['public-interactions.json'].entries;
const privateRows=artifacts['private-solutions.json'].entries;
const nodes=artifacts['knowledge.json'].entries;
const diffs=artifacts['diff-v2-v3.json'].entries;
const oldIds=new Set(input.inventory.entries.map(e=>e.interaction_id));
const oldNodes=new Set(input.inventory.entries.map(e=>e.knowledge_node_id));
assert.equal(new Set(publicRows.map(r=>r.slug)).size,900);
assert.equal(new Set(nodes.map(n=>n.slug)).size,300);
assert.equal(nodes.filter(n=>!oldNodes.has(n.id)).length,5);
assert.equal(publicRows.filter(r=>!oldIds.has(r.interaction_id)).length,15);
for(let i=0;i<900;i++) {
  const pub=publicRows[i], priv=privateRows[i],diff=diffs[i];
  assert.equal(pub.interaction_id,priv.interaction_id);
  assert.ok(nodes.some(n=>n.id===pub.knowledge_node_id));
  assert.deepEqual({...pub,...priv}, {...diff.after,historical:pub.historical});
  assert.deepEqual(Object.keys(pub).sort(),['interaction_id','knowledge_node_id','slug','domain',
    'interaction_type','base_difficulty','prompt','public_payload','historical'].sort());
  for(const key of Object.keys(diff.before) as (keyof typeof diff.before)[]) {
    assert.equal(diff.changed.includes(key),json(diff.before[key])!==json(diff.after[key]));
  }
}
for(const m of artifacts['replacement-mapping.json'].entries) {
  assert.equal(replacements[m.historical_slug],m.slug); assert.equal(m.transfer_player_state,false);
  assert.ok(!oldNodes.has(m.id)); assert.equal(m.interactions.length,3);
  for(const i of m.interactions) {assert.ok(oldIds.has(i.historical_id)); assert.ok(!oldIds.has(i.id));}
}
assert.deepEqual(diffs.filter(d=>d.changed.includes('interaction_type')).map(d=>d.historical_slug).sort(),[
  'commission-europeenne-propose-lois-short','democratie-athenienne-limites-reponse-courte','hors-jeu-loi-short','qpc-cours-filtre-short'].sort());
assert.match(identity('knowledge:test'),/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
assert.notEqual(identity('knowledge:test'),identity('interaction:test'));
function reject(change:(v:ReturnType<typeof loadInputs>)=>void) {
  const copy=structuredClone(input); change(copy); assert.throws(()=>buildStaging(copy));
}
reject(v=>{v.batches[0].entries.pop();});
reject(v=>{v.batches[0].entries[0]=v.batches[0].entries[1];});
reject(v=>{v.batches[0].entries[0].interaction_id=identity('unknown');});
reject(v=>{v.batches[0].entries[0].base.prompt='drift';});
reject(v=>{v.batches[0].entries[0].domain='other';});
reject(v=>{v.batches[0].entries[0].proposed.difficulty=6;});
reject(v=>{v.batches[0].source_release='other';});
reject(v=>{v.inventory.entries[0].knowledge_node_id=identity('changed');});
const find=(v:ReturnType<typeof loadInputs>,type:string)=>v.batches.flatMap(b=>b.entries).find(e=>e.proposed.type===type)!;
reject(v=>{find(v,'qcm').proposed.solution_payload.correct_option_id='absent';});
reject(v=>{const e=find(v,'qcm'); e.proposed.public_payload.options![1]=e.proposed.public_payload.options![0];});
reject(v=>{find(v,'true_false').proposed.solution_payload.value=undefined;});
reject(v=>{find(v,'short_answer').proposed.solution_payload.accepted_answers=[];});
reject(v=>{find(v,'short_answer').grading_examples!.reject.push(find(v,'short_answer').proposed.solution_payload.accepted_answers![0]);});
reject(v=>{const e=v.batches.flatMap(b=>b.entries).find(e=>e.category==='D')!; e.replacement!.proposed_node_slug='wrong';});
reject(v=>{const e=find(v,'true_false'); e.proposed.public_payload={options:[{id:'a',label:'leak'}]};});
const snapshot=Object.fromEntries(Object.entries(artifacts).map(([name,value])=>[name,sha(json(value))]));
const snapshotFile='docs/editorial/v3/STAGING_ARTIFACTS_SHA256.json';
if(process.argv.includes('--record-snapshot')) fs.writeFileSync(snapshotFile,json(snapshot));
else assert.deepEqual(snapshot,JSON.parse(fs.readFileSync(snapshotFile,'utf8')),'Reviewed diff snapshot drift');
console.log('PASS V3 staging: 900 public/private/diff joins; 300 identities; five substitutions; four type changes; deterministic snapshot; 15 mutation probes.');
