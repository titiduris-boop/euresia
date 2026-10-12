import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gradeShortAnswer} from '../lib/learning/answer-validation-v1.ts';
import {validateContent} from './validate-content.mjs';

const base='02a4b8bae668368f8101467c788e4833dfacd710';
const root='content/nodes/sciences/';
const original=(file:string)=>JSON.parse(execFileSync('git',['show',`${base}:${file}`],{encoding:'utf8'}));
const catalyst='catalyseur-voie-reactionnelle-alternative.json';
assert.deepEqual(JSON.parse(readFileSync(root+catalyst,'utf8')),original(root+catalyst),'Previously revised catalyst remains entirely unchanged');
const files=readdirSync(root).filter(f=>f.endsWith('.json')&&f!==catalyst);
assert.equal(files.length,45);
// Genuine equivalents and tempting confusions, evaluated by the unchanged grader.
const examples: [string,string[],string[]][]=[
 ['acides-bases-ph-echelle',['pH','ph','le pH'],['pOH','acidité','température']],
 ['adn-genes-chromosomes',['ADN','adn','DNA','acide désoxyribonucléique'],['ARN','ATP','chromosome']],
 ['adn-structure-double-helice',['double hélice','une double hélice'],['simple hélice','double brin']],
 ['antibiotiques-resistance-selection',['antibiorésistance','résistance aux antibiotiques'],['résistance aux antiviraux','allergie']],
 ['atome-noyau-electrons',['protons','un proton'],['neutrons','électrons']],
 ['bacteries-virus-differences',['cellule hôte','une cellule hôte'],['virus','cellule morte']],
 ['biodiversite-especes-ecosystemes',['diversité génétique','la diversité génétique'],['diversité des espèces','diversité culturelle']],
 ['cellule-organites-fonctions',['noyau','le noyau cellulaire'],['mitochondrie','ribosome']],
 ['conservation-energie-transformation',['conservation de l’énergie','loi de conservation de l’énergie'],['conservation de la masse','entropie']],
 ['cycle-carbone-reservoirs-terre',['cycle du carbone','le cycle du carbone'],['cycle de l’eau','photosynthèse']],
 ['echelle-ph-logarithmique',['ions hydrogène','H+','h+','protons'],['H-','OH-','hydrogène moléculaire','H2']],
 ['effet-doppler-frequence-onde',['Doppler','effet Doppler-Fizeau'],['effet de serre','réfraction']],
 ['effet-serre-naturel-renforce',['effet de serre','l’effet de serre renforcé'],['trou dans la couche d’ozone','réflexion']],
 ['empreinte-carbone-cycle-vie',['empreinte carbone','l’empreinte carbone'],['empreinte au sol','pH']],
 ['energie-puissance-difference',['Joule','joule','J','le joule'],['W','watt','j','joule par seconde']],
 ['entropie-seconde-loi-thermodynamique',['froid','plus froid','un corps plus froid'],['chaud','plus chaud']],
 ['genes-alleles-heredite',['allèle','des allèles'],['gène','chromosome']],
 ['lois-newton-mouvement',['Newton','Isaac Newton'],['Einstein','Galilée']],
 ['lumiere-refraction-reflexion',['réflexion','réflexion totale interne'],['réfraction','absorption']],
 ['mercure-planete-plus-proche-soleil',['88','88 jours terrestres','quatre vingt huit'],['87','89','88 heures','58,6']],
 ['methode-scientifique-hypothese-reproductibilite',['hypothèse','une hypothèse'],['dogme','certitude']],
 ['microbiome-humain-ecosysteme',['microbiote','un microbiote','flore microbienne'],['microbiome','métabolisme']],
 ['mitose-repartition-chromosomes',['mitose','la mitose'],['méiose','division réductionnelle']],
 ['ondes-electromagnetiques-spectre',['ondes électromagnétiques','rayonnement électromagnétique'],['ondes sonores','ondes mécaniques']],
 ['osmose-membrane-semi-permeable',['osmose','l’osmose'],['diffusion simple','osmose inverse','filtration']],
 ['photosynthese-energie-lumineuse',['chloroplaste','des chloroplastes'],['chlorophylle','mitochondrie']],
 ['photosynthese-respiration-cellulaire',['photosynthèse','la photosynthèse'],['respiration cellulaire','fermentation']],
 ['probabilite-statistique-correlation-causation',['corrélation','une corrélation négative'],['causalité','indépendance']],
 ['reactions-chimiques-conservation-masse',['nombre d’atomes','le nombre d’atomes de chaque élément'],['nombre de molécules','volume']],
 ['relativite-restreinte-espace-temps',['constante','invariante','la même'],['variable','infinie','299 792 458']],
 ['revolution-terre-autour-soleil',['Soleil','le soleil'],['Lune','Terre']],
 ['selection-naturelle-evolution',['dérive génétique','la dérive'],['sélection naturelle','sélection artificielle']],
 ['selection-naturelle-variation-hereditaire',['générations','au fil des générations'],['jours','adaptation individuelle']],
 ['spectre-electromagnetique-lumiere-visible',['violet','violette'],['rouge','ultraviolet']],
 ['systeme-immunitaire-inne-adaptatif',['immunité adaptative','immunité acquise'],['immunité innée','anticorps']],
 ['tableau-periodique-elements',['numéro atomique','le numéro atomique'],['masse atomique','nombre de neutrons']],
 ['tectonique-plaques-cycle-roches',['métamorphiques','roches métamorphiques'],['magmatiques','sédimentaires']],
 ['theorie-big-bang-expansion',['Big Bang','le modèle du Big Bang'],['état stationnaire','géocentrisme']],
 ['theorie-cellulaire-unite-vie',['cellule','une cellule'],['atome','virus']],
 ['theorie-microbienne-maladies-infectieuses',['microbes','les micro-organismes'],['froid','cellules humaines']],
 ['thermodynamique-premier-second-principe',['énergie interne','l’énergie interne'],['chaleur','travail','température']],
 ['troisieme-loi-newton-action-reaction',['troisième loi','3','trois','3e'],['2','deuxième loi','première loi']],
 ['vaccins-memoire-immunitaire',['mémoire immunitaire','mémoire immunologique'],['mémoire musculaire','immunité innée']],
 ['vitesse-lumiere-vide',['mètre','un mètre','le mètre'],['kilomètre','seconde','M','m']],
];
assert.equal(examples.length,44,'Galileo has two QCM and no short answer; do not change its types');
assert.equal(new Set(examples.map(e=>e[0])).size,44);
let rewritten=0;
for(const file of files){
 const n=JSON.parse(readFileSync(root+file,'utf8'));
 const prior=original(root+file);
 assert.deepEqual(validateContent(n),[],file);
 assert.equal(n.interactions.length,3);
 const metadata=(node:typeof n)=>({...node,interactions:undefined,sources:undefined});
 assert.deepEqual(metadata(n),metadata(prior),`${file}: card metadata preserved`);
 for(const [index,q] of n.interactions.entries()){
  const before=prior.interactions[index];
  const identity=(item:typeof q)=>({...item,prompt:undefined,correction:undefined,options:item.options?.map((o:{id:string})=>({id:o.id})),solution:{...item.solution,accepted_answers:undefined}});
  assert.deepEqual(identity(q),identity(before),`${file}: stable identity, type, level, truth and grading metadata`);
  assert.notEqual(q.prompt,before.prompt,`${file}: prompt rewritten`);
  assert.notEqual(q.correction,before.correction,`${file}: correction rewritten`);
  rewritten++;
  if(q.type==='QCM')assert.equal(q.options.length,4);
  if(q.type==='TRUE_FALSE')assert.ok(q.correction.startsWith(q.solution.correct?'Vrai.':'Faux.'),`${file}: boolean matches feedback`);
  if(q.type==='SHORT_ANSWER'){
   assert.equal(q.solution.accepted_answers[0],before.solution.accepted_answers[0],`${file}: same canonical answer`);
   for(const a of before.solution.accepted_answers)assert.equal(gradeShortAnswer(a,q.solution).isCorrect,true,`${file}: preserve previously valid ${a}`);
   for(const a of q.solution.accepted_answers)assert.equal(gradeShortAnswer(a,q.solution).isCorrect,true);
   assert.ok(examples.some(e=>e[0]+'.json'===file),`${file}: semantic cases required`);
  }
 }
}
assert.equal(rewritten,135);
let cases=0;
for(const [slug,accepted,rejected] of examples){
 const n=JSON.parse(readFileSync(root+slug+'.json','utf8'));
 const q=n.interactions.find((q:{type:string})=>q.type==='SHORT_ANSWER');
 for(const answer of accepted){assert.equal(gradeShortAnswer(answer,q.solution).isCorrect,true,`${slug}: accept ${answer}`);cases++;}
 for(const answer of rejected){assert.equal(gradeShortAnswer(answer,q.solution).isCorrect,false,`${slug}: reject ${answer}`);cases++;}
}
console.log(`Science editorial V2 PASS: 45 cards / 135 rewritten interactions; catalyst unchanged; all original canonical answers, IDs, types, levels and truth values retained; ${cases} positive/negative grading cases`);
