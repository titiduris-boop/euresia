import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const base='bb73a44ba84e0a91b2dee4744ebfc5d4e241c992';
const root='content/nodes/politique-institutions/';
const proposals=JSON.parse(readFileSync('docs/editorial/CULTURE_G_V2_INSTITUTIONS_PROPOSALS.json','utf8'));
const batch=Number(process.argv[2]);
const edits=proposals.filter(e=>e.batch===batch).map(e=>{
 const file=root+e.slug+'.json';const before=JSON.parse(readFileSync(file,'utf8'));const after=structuredClone(before);
 assert.equal(e.questions.length,3);
 e.questions.forEach(([prompt,correction,options,aliases],i)=>{
  const q=after.interactions[i];Object.assign(q,{prompt,correction});
  if(options){assert.equal(options.length,4);q.options.forEach((o,j)=>o.text=options[j]);}
  if(aliases)for(const a of aliases)if(!q.solution.accepted_answers.includes(a))q.solution.accepted_answers.push(a);
 });
 return {file,before,after};
});
assert.equal(edits.length,6);
if(batch===1)writeFileSync('docs/editorial/CULTURE_G_V2_HISTORICAL_INSTITUTIONS_ALLOWLIST.json',JSON.stringify({schemaVersion:2,baseCommit:base,reviewDate:'2026-10-12',purpose:'Six fiches Institutions historiques : réécriture explicite, sans modification des vérités de notation.',revisions:edits.map(e=>({file:e.file,knowledgeSlug:e.before.slug,before:e.before.interactions,after:e.after.interactions}))},null,2)+'\n');
for(const e of edits)writeFileSync(e.file,JSON.stringify(e.after,null,2)+'\n');
console.log(`Institutions batch ${batch}: ${edits.length} cards`);
