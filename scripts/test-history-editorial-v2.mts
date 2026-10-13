import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gradeShortAnswer} from '../lib/learning/answer-validation-v1.ts';
import {validateContent} from './validate-content.mjs';

// Reviewed semantic examples: legitimate variants and tempting wrong answers.
// These exercise the real grader, including dates, names, articles and acronyms.
const fixtures: [string, string[], string[]][] = [
 ['chute-constantinople-1453',['Mehmed II','Mehmet 2','mehmet 2'],['Mehmed III','Soliman']],
 ['chute-mur-berlin-1989',['novembre','en novembre'],['octobre','1989']],
 ['code-hammurabi-babylone',['Hammurabi','le roi Hammurabi'],['Nabuchodonosor','Babylone']],
 ['conference-bandung-1955',['29','vingt neuf pays'],['28','30','1955']],
 ['invention-imprimerie-gutenberg',['Mayence','Mainz'],['Strasbourg','Berlin']],
 ['magna-carta-1215',['1215','en 1215'],['1216','1512']],
 ['prise-bastille',['Bastille','la forteresse de la Bastille'],['les Invalides','le Louvre']],
 ['reforme-protestante-1517-luther',['1517','en 1517'],['1518','1598']],
 ['neolithique-sedentarisation-agriculture',['domestication','la domestication'],['agriculture','sédentarisation']],
 ['mesopotamie-premieres-villes-ecriture',['cunéiforme','l’écriture cunéiforme'],['hiéroglyphes','alphabet']],
 ['premieres-villes-ecriture-mesopotamie',['Tigre','le Tigre'],['Nil','Euphrate']],
 ['guerres-mediques-grece-perse',['l’Empire perse','les Perses','l’Empire achéménide'],['Empire romain','Salamine']],
 ['republique-romaine-institutions',['Sénat','le Sénat romain'],['consuls','comices']],
 ['pax-romana-empire',['Auguste','Octave'],['Jules César','Marc Aurèle']],
 ['empire-romain-occident-476',['l’Orient','l’Empire byzantin'],['Occident','l’Empire romain d’Occident']],
 ['empire-byzantin-constantinople',['Constantin','Constantin Ier','constantin 1er'],['Constantin II','Justinien']],
 ['pierre-rosette-hieroglyphes',['la pierre de Rosette','Rosette'],['obélisque de Louxor','pierre de taille']],
 ['croisades-causes-consequences',['Urbain II','le pape Urbain II','urbain 2'],['Urbain III','Innocent III']],
 ['empire-mongol-expansion',['Gengis Khan','Temoudjin'],['Kubilai Khan','Tamerlan']],
 ['mansa-musa-pelerinage-mali',['La Mecque','Mecque'],['Médine','Tombouctou']],
 ['routes-soie-echanges-eurasiens',['la Chine','de Chine'],['Inde','Japon']],
 ['routes-soie-echanges',['bouddhisme','le bouddhisme'],['hindouisme','islam']],
 ['routes-transsahariennes-echanges',['or','de l’or'],['sel','argent','ivoire']],
 ['imprimerie-gutenberg-revolution',['Johannes Gutenberg','Gutenberg'],['Bi Sheng','Léonard de Vinci']],
 ['renaissance-humanisme-imprimerie',['Italie','en Italie'],['France','Grèce']],
 ['reforme-protestante-causes',['Martin Luther','Luther'],['Jean Calvin','Érasme']],
 ['guerres-religion-france',['Henri IV','Henri de Navarre','henri 4'],['Henri III','Louis XIV']],
 ['monarchie-absolue-louis-xiv',['Versailles','le château de Versailles'],['Fontainebleau','Chambord']],
 ['premier-tour-du-monde-magellan-elcano',['Elcano','Juan Sebastián Elcano'],['Magellan','Colomb']],
 ['traite-tordesillas-1494',['Tordesillas','le traité de Tordesillas'],['traité de Saragosse','traité de Versailles']],
 ['revolution-francaise-1789-causes',['1789','en 1789'],['1792','1788']],
 ['haiti-independance-1804',['Haïti','république d’Haïti'],['République dominicaine','Cuba']],
 ['premiere-guerre-mondiale-guerre-totale',['les poilus','poilu'],['grognards','tommies']],
 ['traite-versailles-ordre-europeen',['la Société des Nations','SDN'],['ONU','OTAN']],
 ['shoah-genocide-nazi',['Shoah','la Shoah'],['Holocauste','guerre mondiale','génocide arménien']],
 ['guerre-froide-blocs-crises',['l’Union soviétique','URSS'],['Russie','Chine','OTAN']],
 ['decolonisation-independance-processus',['Inde','l’Inde'],['Pakistan','Indonésie']],
];
assert.equal(fixtures.length,37);
assert.equal(new Set(fixtures.map(f=>f[0])).size,37);
const base='01189076ecbaff21e1a197c06ccd9f74395d4d6a';
let examples=0;
for(const [slug,accepted,rejected] of fixtures){
 const file=`content/nodes/histoire/${slug}.json`;
 const node=JSON.parse(readFileSync(file,'utf8'));
 const prior=JSON.parse(execFileSync('git',['show',`${base}:${file}`],{encoding:'utf8'}));
 assert.deepEqual(validateContent(node),[],file);
 const identity=(n: typeof node)=>({...n,sources:undefined,interactions:n.interactions.map((q: Record<string,unknown>)=>({slug:q.slug,id:q.id,type:q.type,difficulty:q.difficulty,optionIds:Array.isArray(q.options)?q.options.map((o: {id:string})=>o.id):undefined}))});
 assert.deepEqual(identity(node),identity(prior),`${slug}: only editorial fields and sources may change`);
 for(const [index,q] of node.interactions.entries()){
  assert.notEqual(q.prompt,prior.interactions[index].prompt,`${slug}: each prompt was reviewed and rewritten`);
  assert.notEqual(q.correction,prior.interactions[index].correction,`${slug}: each correction was rewritten`);
  assert.deepEqual({...q.solution,accepted_answers:undefined},{...prior.interactions[index].solution,accepted_answers:undefined},`${slug}: grading truth and metadata preserved`);
  if(q.type==='QCM')assert.equal(q.options.length,4);
  if(q.type==='TRUE_FALSE')assert.ok(q.correction.startsWith(q.solution.correct?'Vrai.':'Faux.'),`${slug}: correction matches boolean truth`);
 }
 const short=node.interactions.find((q: {type:string})=>q.type==='SHORT_ANSWER');
 for(const answer of accepted){assert.equal(gradeShortAnswer(answer,short.solution).isCorrect,true,`${slug}: accept ${answer}`);examples++;}
 for(const answer of rejected){assert.equal(gradeShortAnswer(answer,short.solution).isCorrect,false,`${slug}: reject ${answer}`);examples++;}
 for(const answer of short.solution.accepted_answers)assert.equal(gradeShortAnswer(answer,short.solution).isCorrect,true);
}
console.log(`History editorial V2 PASS: 37 revised cards, 111 rewritten prompts/corrections, stable identities and grading truths; ${examples} positive/negative semantic grading cases`);
