import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gradeShortAnswer} from '../lib/learning/answer-validation-v1.ts';
const root='content/nodes/arts-culture/';
const base='bb73a44ba84e0a91b2dee4744ebfc5d4e241c992';
// Genuine equivalents and names/concepts that must not be confused with them.
const examples:[string,string[],string[]][]=[
 ['allegorie-caverne-platon',['Platon'],['Aristote','Socrate']],
 ['angkor-ville-temples-hydraulique',['bassins','canaux','digues','baray'],['temples','routes']],
 ['architecture-gothique-caracteristiques',['vitrail','des vitraux'],['arc-boutant','mosaïque']],
 ['arcs-voutes-architecture-romaine',['voûte en berceau','berceau'],['voûte d’arêtes','arc-boutant']],
 ['art-conceptuel-idee-oeuvre',['Duchamp'],['Picasso','Magritte']],
 ['brecht-distanciation-theatrale',['Brecht'],['Beckett','Ibsen']],
 ['chanson-de-geste-roland',['chanson de geste'],['roman courtois','sonnet']],
 ['chinua-achebe-roman-postcolonial',['Achebe'],['Ngugi wa Thiong’o','Wole Soyinka']],
 ['cinema-bollywood-industrie-codes',['Mumbai','Bombay'],['Delhi','Chennai']],
 ['clair-obscur-peinture-baroque',['Le Caravage','Caravaggio'],['Raphaël','Michel-Ange']],
 ['composantes-opera',['air','aria'],['récitatif','ouverture']],
 ['courant-de-conscience-litterature',['Woolf'],['Joyce','Jane Austen']],
 ['cubisme-picasso-braque',['Braque'],['Matisse','Cézanne']],
 ['dante-divine-comedie',['Dante'],['Pétrarque','Boccace']],
 ['dostoievski-roman-psychologique',['Dostoevsky','Fedor Dostoievski'],['Tolstoï','Tchekhov']],
 ['estampe-japonaise-ukiyo-e',['bois','une planche de bois'],['cuivre','pierre']],
 ['fugue-voix-sujet-musical',['sujet musical'],['contre-sujet','coda']],
 ['gamelan-indonesien-rythmes-instruments',['Indonésie'],['Malaisie','Inde']],
 ['grande-mosquee-djenne-architecture-terre',['Mali'],['Sénégal','Niger']],
 ['grande-vague-hokusai-estampe',['Katsushika Hokusai'],['Hiroshige','Utamaro']],
 ['impressionnisme-lumiere-instant',['Monet'],['Manet','Renoir']],
 ['leonard-de-vinci-renaissance',['sfumato'],['clair-obscur','perspective']],
 ['mahabharata-epopee-indienne',['Inde'],['Indonésie','Chine']],
 ['masques-fonctions-societes-africaines',['danse rituelle'],['chant','sculpture']],
 ['moliere-comedie-caractere',['avarice','être avare'],['hypocrisie','jalousie']],
 ['montage-langage-cinematographique',['montage cinématographique'],['cadrage','tournage']],
 ['motifs-geometriques-art-islamique',['calligraphie'],['typographie','arabesque']],
 ['neuvieme-symphonie-beethoven',['Schiller'],['Goethe','Beethoven']],
 ['nuit-etoilee-van-gogh',['1889','en 1889'],['1888','1890']],
 ['odyssee-homere',['Homère'],['Virgile','Hésiode']],
 ['ordres-architecturaux-grecs',['ordre dorique'],['ionique','corinthien']],
 ['origines-jazz-nouvelle-orleans',['XXe siècle','20e','vingtième siècle'],['XIXe siècle','21e']],
 ['periodes-musique-classique',['Wolfgang Amadeus Mozart'],['Haydn','Beethoven']],
 ['perspective-lineaire-renaissance',['Brunelleschi'],['Alberti','Léonard de Vinci']],
 ['premieres-projections-lumiere-1895',['Cinématographe'],['kinétoscope','lanterne magique']],
 ['racines-blues-histoire-musicale',['jazz'],['blues','techno']],
 ['renaissance-humanisme-redecouverte-antiquite',['enseignement'],['alchimie','navigation']],
 ['surrealisme-inconscient',['écriture automatique'],['cubisme','perspective']],
 ['theatre-nogaku-noh-kyogen',['Japon'],['Chine','Corée']],
 ['toy-story-animation-ordinateur',['Pixar'],['DreamWorks','Disney']],
 ['tragedie-grecque-conventions',['Athènes'],['Sparte','Rome']],
 ['unesco-protection-patrimoine',['UNESCO','unesco'],['ONU','1972']],
 ['wayang-theatre-ombres-indonesie',['Indonésie'],['Inde','Thaïlande']],
];
assert.equal(examples.length,43,'SXSW retains two QCM and no short answer');
assert.equal(readdirSync(root).filter(f=>f.endsWith('.json')).length,44);
let count=0;
const metadataApproval=JSON.parse(readFileSync('docs/editorial/CULTURE_G_V2_APPROVED_GRADING_METADATA.json','utf8'));
assert.deepEqual(metadataApproval.decisions.map((d:{slug:string})=>d.slug),['unesco-protection-patrimoine-reponse-courte']);
for(const file of readdirSync(root).filter(f=>f.endsWith('.json'))){
 const n=JSON.parse(readFileSync(root+file,'utf8'));
 const prior=JSON.parse(execFileSync('git',['show',base+':'+root+file],{encoding:'utf8'}));
 assert.deepEqual({...n,interactions:undefined},{...prior,interactions:undefined});
 n.interactions.forEach((q:typeof n.interactions[number],i:number)=>{
  const stable=(x:typeof q)=>({...x,prompt:undefined,correction:undefined,options:x.options?.map((o:{id:string})=>({id:o.id})),solution:{...x.solution,accepted_answers:undefined}});
  if(q.slug==='unesco-protection-patrimoine-reponse-courte'){
   const decision=metadataApproval.decisions[0];
   assert.equal(decision.before,'date');assert.equal(decision.after,'name');assert.equal(decision.approvalText,'Corriger en name');
   assert.equal(prior.interactions[i].solution.answer_kind,decision.before);
   assert.equal(q.solution.answer_kind,decision.after);
   assert.deepEqual(stable(q),stable({...prior.interactions[i],solution:{...prior.interactions[i].solution,answer_kind:decision.after}}));
  }else assert.deepEqual(stable(q),stable(prior.interactions[i]));
  if(q.type==='SHORT_ANSWER'){
   assert.equal(q.solution.accepted_answers[0],prior.interactions[i].solution.accepted_answers[0]);
   for(const a of q.solution.accepted_answers){assert.equal(gradeShortAnswer(a,q.solution).isCorrect,true,n.slug+': '+a);count++;}
  }
 });
}
for(const [slug,accepted,rejected] of examples){
 const n=JSON.parse(readFileSync(root+slug+'.json','utf8'));
 const q=n.interactions.find((q:{type:string})=>q.type==='SHORT_ANSWER');
 for(const a of accepted){assert.equal(gradeShortAnswer(a,q.solution).isCorrect,true,slug+': accept '+a);count++;}
 for(const a of rejected){assert.equal(gradeShortAnswer(a,q.solution).isCorrect,false,slug+': reject '+a);count++;}
}
console.log(`Arts editorial V2 PASS: 44 cards; stable grading since handover; ${count} accepted/refused grading cases`);
