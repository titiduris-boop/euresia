import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gradeShortAnswer} from '../lib/learning/answer-validation-v1.ts';
const root='content/nodes/geographie/';
const base='bb73a44ba84e0a91b2dee4744ebfc5d4e241c992';
const cases:[string,string[],string[]][]=[
 ['ceinture-feu-pacifique',['subduction','la subduction'],['collision','divergence']],
 ['equateur-hemispheres-terre',['équateur','l’équateur'],['tropique','Greenwich']],
 ['formation-himalaya-collision-plaques',['Inde','sous-continent indien'],['Chine','Eurasie']],
 ['meridien-greenwich-longitude-zero',['Greenwich'],['Londres','Paris']],
 ['mousson-renversement-saisonnier-vents',['continents et océans','terre et mer'],['pôles et équateur','atmosphère et espace']],
 ['nil-mer-mediterranee',['Égypte','l’Égypte'],['Soudan','Éthiopie']],
 ['sahel-zone-transition-climatique',['Sahara','le Sahara'],['Kalahari','Namib']],
 ['transition-demographique',['faibles','les deux sont faibles'],['élevées','mortalité faible et fécondité élevée']],
 ['projection-mercator-distortions',['angles','conformité'],['distances','superficies']],
 ['risques-naturels-vulnerabilite',['exposition','l’exposition'],['vulnérabilité','aléa']],
 ['climat-meteo-difference',['30','30 ans'],['3','300']],
 ['zones-economiques-exclusives',['200'],['12','200 kilomètres']],
];
let count=0;
const revised=new Set(cases.slice(0,10).map(c=>c[0]));
assert.equal(readdirSync(root).filter(f=>f.endsWith('.json')).length,42);
for(const file of readdirSync(root).filter(f=>f.endsWith('.json'))){
 const n=JSON.parse(readFileSync(root+file,'utf8'));
 const old=JSON.parse(execFileSync('git',['show',base+':'+root+file],{encoding:'utf8'}));
 assert.deepEqual({...n,interactions:undefined},{...old,interactions:undefined});
 if(!revised.has(n.slug)){assert.deepEqual(n,old);continue;}
 n.interactions.forEach((q:typeof n.interactions[number],i:number)=>{
  const prior=old.interactions[i];
  const stable=(x:typeof q)=>({...x,prompt:undefined,correction:undefined,options:x.options?.map((o:{id:string})=>({id:o.id}))});
  assert.deepEqual(stable(q),stable(prior),`${n.slug}: stable grading, identities and levels`);
  assert.notEqual(q.prompt,prior.prompt);assert.notEqual(q.correction,prior.correction);
  if(q.type==='TRUE_FALSE')assert.ok(q.correction.startsWith(q.solution.correct?'Vrai.':'Faux.'));
 });
}
for(const [slug,accepted,rejected] of cases){
 const n=JSON.parse(readFileSync(root+slug+'.json','utf8'));
 const q=n.interactions.find((q:{type:string})=>q.type==='SHORT_ANSWER');
 for(const answer of accepted){assert.equal(gradeShortAnswer(answer,q.solution).isCorrect,true,slug+': '+answer);count++;}
 for(const answer of rejected){assert.equal(gradeShortAnswer(answer,q.solution).isCorrect,false,slug+': reject '+answer);count++;}
}
console.log(`Geography editorial V2 PASS: 42 cards; previous 32 frozen; ten final cards preserve grading; ${count} semantic cases`);
