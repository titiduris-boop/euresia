import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gradeShortAnswer} from '../lib/learning/answer-validation-v1.ts';
const root='content/nodes/politique-institutions/';
const base='bb73a44ba84e0a91b2dee4744ebfc5d4e241c992';
const proposals=JSON.parse(readFileSync('docs/editorial/CULTURE_G_V2_INSTITUTIONS_PROPOSALS.json','utf8'));
assert.equal(proposals.length,42,'All institution cards must be reviewed');
assert.equal(new Set(proposals.map((p:{slug:string})=>p.slug)).size,proposals.length);
assert.equal(readdirSync(root).filter(f=>f.endsWith('.json')).length,42);
let cases=0;
for(const p of proposals){
 const file=root+p.slug+'.json';
 const n=JSON.parse(readFileSync(file,'utf8'));
 const old=JSON.parse(execFileSync('git',['show',base+':'+file],{encoding:'utf8'}));
 assert.deepEqual({...n,interactions:undefined},{...old,interactions:undefined},`${p.slug}: metadata and Mathis preserved`);
 n.interactions.forEach((q:typeof n.interactions[number],i:number)=>{
  const prior=old.interactions[i];
  const stable=(x:typeof q)=>({...x,prompt:undefined,correction:undefined,options:x.options?.map((o:{id:string})=>({id:o.id})),solution:{...x.solution,accepted_answers:undefined}});
  assert.deepEqual(stable(q),stable(prior),`${p.slug}: identities, types, levels and correct answers preserved`);
  assert.notEqual(q.prompt,prior.prompt);assert.notEqual(q.correction,prior.correction);
  if(q.type==='TRUE_FALSE')assert.ok(q.correction.startsWith(q.solution.correct?'Vrai.':'Faux.'));
  if(q.type==='QCM')assert.equal(q.options.length,4);
  if(q.type==='SHORT_ANSWER'){
   assert.equal(q.solution.accepted_answers[0],prior.solution.accepted_answers[0]);
   for(const answer of new Set([...prior.solution.accepted_answers,...q.solution.accepted_answers])){assert.equal(gradeShortAnswer(answer,q.solution).isCorrect,true,p.slug+': accept '+answer);cases++;}
   assert.ok(p.rejected.length>=2);
   for(const answer of p.rejected){assert.equal(gradeShortAnswer(answer,q.solution).isCorrect,false,p.slug+': reject '+answer);cases++;}
  }
 });
}
console.log(`Institutions editorial V2 PASS: ${proposals.length} reviewed cards; stable truths and Mathis fields; ${cases} grading cases`);
