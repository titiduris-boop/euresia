// READ ONLY. This script never imports, upserts, deletes, migrates or synchronizes.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createClient} from '@supabase/supabase-js';
import {loadContentCatalog} from './content/catalog-v2.mjs';
import {gradeShortAnswer} from '../lib/learning/answer-validation-v1.ts';
const expectedProject='ishxjyxupdjooiundlfq';
const tables=['domains','themes','chapters','knowledge_nodes','knowledge_node_sources','interactions','interaction_solutions','missions','mission_steps'];
const gitCommit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const snapshotIndex=process.argv.indexOf('--snapshot');
const snapshotFile=snapshotIndex>=0?process.argv[snapshotIndex+1]:null;
const backup=snapshotFile?JSON.parse(readFileSync(snapshotFile,'utf8')):{schemaVersion:1,project:expectedProject,createdAt:new Date().toISOString(),gitCommit,tables:{}};
assert.equal(backup.project,expectedProject);
if(snapshotFile)assert.equal(backup.consistency,'SINGLE_STATEMENT_MVCC_SNAPSHOT');
if(!snapshotFile){
const env=Object.fromEntries(readFileSync('.env.local','utf8').split(/\r?\n/).filter(l=>/^[A-Z_]+=.*/.test(l)).map(l=>{const i=l.indexOf('=');return [l.slice(0,i),l.slice(i+1).trim().replace(/^(["'])(.*)\1$/,'$2')];}));
assert.equal(new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname,expectedProject+'.supabase.co','Unexpected database target');
assert.ok(env.SUPABASE_SECRET_KEY,'Read-only audit needs existing server credentials');
const db=createClient(env.NEXT_PUBLIC_SUPABASE_URL,env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
for(const table of tables){
 const rows=[];
 for(let offset=0;;offset+=1000){
  const {data,error}=await db.from(table).select('*').order(table==='interaction_solutions'?'interaction_id':'id').range(offset,offset+999);
  if(error)throw new Error(`Read failed for ${table}: ${error.code}`);
  rows.push(...data);if(data.length<1000)break;
 }
 backup.tables[table]=rows;
}
}
const local=loadContentCatalog().map(e=>e.content);
assert.equal(local.length,300);assert.equal(local.flatMap(n=>n.interactions).length,900);
const unique=(rows,key)=>{const map=new Map();for(const r of rows){if(r[key]===null)continue;assert.ok(!map.has(r[key]),`Duplicate non-null ${key}`);map.set(r[key],r);}return map;};
const nodes=unique(backup.tables.knowledge_nodes,'slug');
const interactions=unique(backup.tables.interactions,'slug');
const solutions=unique(backup.tables.interaction_solutions,'interaction_id');
const report={schemaVersion:1,mode:'READ_ONLY_NO_WRITES',snapshotMode:snapshotFile?'CONSISTENT_SINGLE_STATEMENT_INPUT':'SEQUENTIAL_REST_READS',project:expectedProject,gitCommit,createdAt:backup.createdAt,counts:Object.fromEntries(tables.map(t=>[t,backup.tables[t].length])),expected:{nodes:300,interactions:900},creates:[],nodeUpdates:[],interactionUpdates:[],deletes:[],legacyPreserved:[],conflicts:[],backup:{verified:false,restoreExecuted:false}};
report.sourceChanges={add:[],update:[],preserveUnlisted:[]};
const localSlugs=new Set(local.map(n=>n.slug));
report.legacyPreserved=backup.tables.knowledge_nodes.filter(n=>!localSlugs.has(n.slug)).map(n=>n.slug);
const nodeFields=['title','core_idea','explanation','context','why_it_matters','memory_hook'];
for(const n of local){
 const remote=nodes.get(n.slug);
 if(!remote){report.creates.push({kind:'knowledge',slug:n.slug});continue;}
 const changed=nodeFields.filter(k=>(n[k]??null)!==(remote[k]??null));
 if(changed.length)report.nodeUpdates.push({slug:n.slug,fields:changed});
 if(remote.base_difficulty!==n.difficulty||remote.knowledge_type!==n.knowledge_type)report.conflicts.push({slug:n.slug,reason:'KNOWLEDGE_IDENTITY_OR_DIFFICULTY'});
 const references=backup.tables.knowledge_node_sources.filter(s=>s.knowledge_node_id===remote.id);
 for(const source of n.sources){
  const matches=references.filter(s=>s.url===source.url);
  if(matches.length>1){report.conflicts.push({slug:n.slug,reason:'DUPLICATE_SOURCE_URL',url:source.url});continue;}
  if(!matches.length)report.sourceChanges.add.push({knowledgeSlug:n.slug,url:source.url});
  else {
   const fields=['title','publisher','accessed_at'].filter(k=>(source[k]??null)!==(matches[0][k]??null));
   if(fields.length)report.sourceChanges.update.push({knowledgeSlug:n.slug,url:source.url,fields});
  }
 }
 report.sourceChanges.preserveUnlisted.push(...references.filter(s=>!n.sources.some(c=>c.url===s.url)).map(s=>({knowledgeSlug:n.slug,url:s.url})));
 for(const q of n.interactions){
  const r=interactions.get(q.slug);
  if(!r){report.creates.push({kind:'interaction',slug:q.slug});continue;}
  const s=solutions.get(r.id);
  if(!s){report.conflicts.push({slug:q.slug,reason:'MISSING_SOLUTION'});continue;}
  if(r.knowledge_node_id!==remote.id||r.interaction_type!==({QCM:'qcm',TRUE_FALSE:'true_false',SHORT_ANSWER:'short_answer'}[q.type])||Number(r.base_difficulty)!==q.difficulty)report.conflicts.push({slug:q.slug,reason:'INTERACTION_IDENTITY_TYPE_OR_DIFFICULTY'});
  const target=q.type==='TRUE_FALSE'?{value:q.solution.correct}:q.solution;
  if(q.type==='TRUE_FALSE'&&s.solution_payload.value!==target.value)report.conflicts.push({slug:q.slug,reason:'BOOLEAN_TRUTH_CHANGE',before:s.solution_payload.value,after:target.value});
  if(q.type==='QCM'&&s.solution_payload.correct_option_id!==target.correct_option_id)report.conflicts.push({slug:q.slug,reason:'CORRECT_OPTION_CHANGE',before:s.solution_payload.correct_option_id,after:target.correct_option_id});
  if(q.type==='SHORT_ANSWER'&&!gradeShortAnswer(q.solution.accepted_answers[0],s.solution_payload).isCorrect)report.conflicts.push({slug:q.slug,reason:'CANONICAL_ANSWER_CHANGE',before:s.solution_payload.accepted_answers,after:q.solution.accepted_answers});
  const payload=q.type==='QCM'?{options:q.options.map(o=>({id:o.id,label:o.text}))}:{};
  const fields=[];
  if(q.prompt!==r.prompt)fields.push('prompt');
  if(JSON.stringify(payload)!==JSON.stringify(r.public_payload))fields.push('public_payload');
  if(q.correction!==s.explanation)fields.push('explanation');
  if(JSON.stringify(target)!==JSON.stringify(s.solution_payload))fields.push('solution_payload');
  if(fields.length)report.interactionUpdates.push({slug:q.slug,fields});
 }
}
// Keep backups outside Git. No player data is copied by this script.
mkdirSync('.editorial-backups',{recursive:true});
const filename=snapshotFile??'.editorial-backups/culture-g-v2-'+backup.createdAt.replace(/[:.]/g,'-')+'.json';
const serialized=snapshotFile?readFileSync(filename,'utf8'):JSON.stringify(backup,null,2)+'\n';
if(!snapshotFile)writeFileSync(filename,serialized,{flag:'wx'});
const hash=value=>createHash('sha256').update(value).digest('hex');
assert.equal(hash(readFileSync(filename)),hash(serialized));
assert.deepEqual(JSON.parse(readFileSync(filename,'utf8')),backup,'Backup round-trip must be exact');
const proofFile='docs/editorial/CULTURE_G_V2_RESTORE_PROOF.json';
const proof=existsSync(proofFile)?JSON.parse(readFileSync(proofFile,'utf8')):null;
const restored=proof?.snapshotSha256===hash(serialized)&&proof?.nativeRestore===true&&proof?.exactAllRows===true;
report.backup={verified:true,file:filename,sha256:hash(serialized),consistency:backup.consistency??'SEQUENTIAL_REST_READS',restoreExecuted:restored,restoreProof:restored?proofFile:null,scope:'Editorial tables only; no player data or production restore'};
writeFileSync('docs/editorial/CULTURE_G_V2_SUPABASE_DRY_RUN.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({mode:report.mode,project:report.project,counts:report.counts,creates:report.creates.length,nodeUpdates:report.nodeUpdates.length,interactionUpdates:report.interactionUpdates.length,sourceChanges:Object.fromEntries(Object.entries(report.sourceChanges).map(([key,rows])=>[key,rows.length])),deletes:0,legacyPreserved:report.legacyPreserved.length,conflicts:report.conflicts.length,backupVerified:true,restoreExecuted:restored},null,2));
