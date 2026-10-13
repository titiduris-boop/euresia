// Offline publication preparation. No connection, migration or remote write.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadContentCatalog} from './content/catalog-v2.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const hash=x=>createHash('sha256').update(x).digest('hex');
const dry=read('docs/editorial/CULTURE_G_V2_SUPABASE_DRY_RUN.json');
const bytes=readFileSync(dry.backup.file);assert.equal(hash(bytes),dry.backup.sha256);
const backup=JSON.parse(bytes),decisions=read('docs/editorial/CULTURE_G_V2_GRADING_DECISIONS.json');
const catalog=loadContentCatalog().map(e=>e.content);
assert.equal(hash(JSON.stringify(catalog)),decisions.catalogSha256);
const canonical=new Map(catalog.flatMap(n=>n.interactions.map(q=>[q.slug,q])));
const solutions=new Map(backup.tables.interaction_solutions.map(s=>[s.interaction_id,s]));
const restoreProof=read('docs/editorial/CULTURE_G_V2_RESTORE_PROOF.json');
const verifiedSnapshotRestore=restoreProof.snapshotSha256===dry.backup.sha256&&restoreProof.nativeRestore===true&&restoreProof.exactAllRows===true;
const before=backup.tables.interactions.map(i=>{
 const s=solutions.get(i.id);assert.ok(s);
 return {interaction_id:i.id,knowledge_node_id:i.knowledge_node_id,interaction_type:i.interaction_type,
  base_difficulty:Number(i.base_difficulty),prompt:i.prompt,public_payload:i.public_payload,solution_payload:s.solution_payload,explanation:s.explanation};
}).sort((a,b)=>a.interaction_id.localeCompare(b.interaction_id));
const byId=new Map(backup.tables.interactions.map(i=>[i.id,i]));
const after=before.map(v=>{
 const q=canonical.get(byId.get(v.interaction_id).slug);if(!q)return v;
 assert.equal(v.interaction_type,{QCM:'qcm',TRUE_FALSE:'true_false',SHORT_ANSWER:'short_answer'}[q.type]);
 assert.equal(v.base_difficulty,q.difficulty);
 return {...v,prompt:q.prompt,public_payload:q.type==='QCM'?{options:q.options.map(o=>({id:o.id,label:o.text}))}:{},
  solution_payload:q.type==='TRUE_FALSE'?{value:q.solution.correct}:q.solution,explanation:q.correction};
});
assert.equal(after.filter(v=>canonical.has(byId.get(v.interaction_id).slug)).length,900);
assert.equal(before.length,923);
assert.equal(dry.legacyPreserved.length,20);
const sourceAdds=[];
for(const n of catalog){
 const remote=backup.tables.knowledge_nodes.find(r=>r.slug===n.slug);assert.ok(remote);
 for(const s of n.sources)if(!backup.tables.knowledge_node_sources.some(r=>r.knowledge_node_id===remote.id&&r.url===s.url))sourceAdds.push({knowledge_node_id:remote.id,...s});
}
const manifest={schemaVersion:1,mode:'OFFLINE_PREPARATION_NO_WRITES',releaseId:'culture-g-v2-'+decisions.catalogSha256.slice(0,16),
 catalogueSha256:decisions.catalogSha256,snapshotSha256:dry.backup.sha256,expected:{nodes:300,questions:900,legacyNodes:20,physicalInteractions:923},
 beforeSha256:hash(JSON.stringify(before)),afterSha256:hash(JSON.stringify(after)),before,after,sourceAdds,
 approvalMissing:decisions.records.filter(r=>!r.humanApproval).map(r=>r.slug),
 verifiedSnapshotRestore,humanReviewApproved:decisions.records.every(r=>r.humanApproval),readyToPublish:false,
 remainingGates:['Refresh snapshot in actual publication window; current snapshot restore is verified',
  ...(!decisions.records.every(r=>r.humanApproval)?['Human decisions for all 92 cases and complete V2 review']:[]),
  'Verified Vercel identity and isolated V2 end-to-end recipe','Version-aware production code deployed before activation','Fresh projection equality and player-integrity checks']};
mkdirSync('.editorial-backups',{recursive:true});
const destination='.editorial-backups/'+manifest.releaseId+'-prepared.json';
writeFileSync(destination,JSON.stringify(manifest,null,2)+'\n');
writeFileSync('docs/editorial/CULTURE_G_V2_PREPARED_RELEASE.json',JSON.stringify({...manifest,before:undefined,after:undefined,sourceAdds:undefined,sourceAddCount:sourceAdds.length,privatePreparedFile:destination},null,2)+'\n');
console.log(JSON.stringify({mode:manifest.mode,releaseId:manifest.releaseId,questions:900,versions:after.length,legacyNodes:20,sourceAdds:sourceAdds.length,approvalMissing:manifest.approvalMissing.length,readyToPublish:false}));
