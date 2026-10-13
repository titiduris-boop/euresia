// Offline evidence only. Never connects to a database or changes content.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadContentCatalog} from './content/catalog-v2.mjs';
import {gradeShortAnswer} from '../lib/learning/answer-validation-v1.ts';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const dry=read('docs/editorial/CULTURE_G_V2_SUPABASE_DRY_RUN.json');
const bytes=readFileSync(dry.backup.file);
const hash=value=>createHash('sha256').update(value).digest('hex');
assert.equal(hash(bytes),dry.backup.sha256);
const backup=JSON.parse(bytes),catalog=loadContentCatalog().map(e=>e.content);
const entries=new Map(catalog.flatMap(n=>n.interactions.map(q=>[q.slug,{n,q}])));
const sourceChecks=read('docs/editorial/CULTURE_G_V2_GRADING_SOURCE_CHECKS.json').checks;
assert.equal(dry.conflicts.length,92);
const records=dry.conflicts.map((conflict,index)=>{
 const {n,q}=entries.get(conflict.slug);
 const old=backup.tables.interactions.find(i=>i.slug===q.slug);
 const solution=backup.tables.interaction_solutions.find(s=>s.interaction_id===old.id);
 const before={interactionId:old.id,knowledgeNodeId:old.knowledge_node_id,type:old.interaction_type,difficulty:Number(old.base_difficulty),prompt:old.prompt,publicPayload:old.public_payload,solutionPayload:solution.solution_payload,explanation:solution.explanation};
 const after={...before,prompt:q.prompt,publicPayload:q.type==='QCM'?{options:q.options.map(o=>({id:o.id,label:o.text}))}:{},solutionPayload:q.type==='TRUE_FALSE'?{value:q.solution.correct}:q.solution,explanation:q.correction};
 const category=q.slug==='externalite-effet-hors-marche-short'?'EQUIVALENT_VARIANT_WITH_REFRAMING':q.type==='TRUE_FALSE'?'LOGICAL_INVERSION_WITH_CHANGED_ASSERTION':'INTENTIONAL_TARGET_CHANGE';
 const verifiedSources=sourceChecks.filter(s=>s.numbers.includes(index+1));
 return {number:index+1,slug:q.slug,nodeSlug:n.slug,domain:n.domain,reason:conflict.reason,category,before,after,beforeSha256:hash(JSON.stringify(before)),afterSha256:hash(JSON.stringify(after)),
  factualRationale:q.correction,sources:n.sources,
  sourceVerification:verifiedSources.length?'TARGETED_V2_FACT_CHECKED':'CATALOG_REFERENCES_NOT_REOPENED_FOR_THIS_DECISION',verifiedSources,
  crossGrading:q.type==='SHORT_ANSWER'?{oldAnswersAgainstV2:before.solutionPayload.accepted_answers.map(answer=>({answer,accepted:gradeShortAnswer(answer,after.solutionPayload).isCorrect})),newAnswersAgainstV1:after.solutionPayload.accepted_answers.map(answer=>({answer,accepted:gradeShortAnswer(answer,before.solutionPayload).isCorrect}))}:null,
  historicalRisk:'Une ancienne présentation corrigée avec la nouvelle solution peut changer de résultat. Conserver l’ancienne version ; ne jamais recalculer les tentatives.',
  proposedDecision:'PUBLISH_AS_NEW_IMMUTABLE_VERSION_ONLY',humanApproval:null,
  metadataDecision:q.slug==='unesco-protection-patrimoine-reponse-courte'?read('docs/editorial/CULTURE_G_V2_APPROVED_GRADING_METADATA.json').decisions[0]:null,
  issues:q.slug==='externalite-effet-hors-marche-short'?['Le terme « effet externe » reste accepté en V2, mais le pluriel historique « les effets externes » ne l’est plus. Cas de reformulation équivalente avec une variation des réponses admises, à examiner humainement.']:[]};
});
const comparisonSha256=hash(JSON.stringify(records.map(r=>({slug:r.slug,beforeSha256:r.beforeSha256,afterSha256:r.afterSha256})).sort((a,b)=>a.slug.localeCompare(b.slug))));
const approvalFile='docs/editorial/CULTURE_G_V2_HUMAN_APPROVAL.json';
const approval=existsSync(approvalFile)?read(approvalFile):null;
const approved=approval?.approved===true&&approval.catalogSha256===hash(JSON.stringify(catalog))&&approval.comparisonSha256===comparisonSha256;
if(approved)for(const r of records)r.humanApproval={approvedBy:approval.approvedBy,reviewDate:approval.reviewDate,reference:approvalFile};
const manifest={schemaVersion:1,status:approved?'HUMAN_APPROVED_TECHNICAL_RELEASE_GATES_PENDING':'PROPOSED_REQUIRES_HUMAN_REVIEW',comparisonSha256,snapshotSha256:dry.backup.sha256,catalogSha256:hash(JSON.stringify(catalog)),counts:{total:92,shortAnswer:76,trueFalse:15,qcm:1},records};
writeFileSync('docs/editorial/CULTURE_G_V2_GRADING_DECISIONS.json',JSON.stringify(manifest,null,2)+'\n');
const answer=v=>JSON.stringify(v.solutionPayload);
const report=['# Culture G V2 — 92 décisions de notation','','Comparaison hors ligne avec la sauvegarde Supabase identifiée et vérifiée par SHA-256. Aucune écriture distante, aucune nouvelle réécriture. Les contrôles de sources sont distingués de la revue humaine.','','75 changements de cible de réponse courte, une reformulation avec variante équivalente (externalité), un changement de cible QCM et 15 changements d’assertion accompagnés de changements de vérité. Les 15 cas ne sont pas tous une simple négation mot pour mot de la V1. Aucune différence n’est neutralisée en restaurant artificiellement une réponse.','',approved?`**Revue humaine validée par l’utilisateur le ${approval.reviewDate}**, sans réserve signalée : « ${approval.approvalText} ». Trace et empreintes dans [la validation humaine](CULTURE_G_V2_HUMAN_APPROVAL.json). Cet accord ne remplace pas les contrôles techniques de publication.`:'**Revue humaine encore requise.** Aucune approbation inventée.','','Le manifeste contient les options, variantes, corrections intégrales, résultats du correcteur entre versions et empreintes avant/après. Les contrôles factuels ciblés sont explicitement distingués des références non réouvertes.','','Risque commun : corriger une question V1 avec une solution V2. Décision : conserver des versions immuables, rattacher chaque parcours à son catalogue et ne recalculer aucun résultat historique.',''];
for(const r of records){
 report.push(`## ${r.number}. ${r.slug}`,'',`Classification : \`${r.category}\`. Décision : nouvelle version uniquement. **${approved?'Revue humaine validée.':'Revue humaine requise.'}**`,'',`V1 : ${r.before.prompt}`,'',`Solution V1 : \`${answer(r.before)}\`.`,``, `V2 : ${r.after.prompt}`,'',`Solution V2 : \`${answer(r.after)}\`.`, '');
 if(r.before.type==='qcm')report.push(`Options V1 : \`${JSON.stringify(r.before.publicPayload)}\`.`,`Options V2 : \`${JSON.stringify(r.after.publicPayload)}\`.`, '');
 report.push(`Justification existante : ${r.factualRationale}`,'',...r.sources.map(s=>`- [${s.title}](${s.url})`),'');
 for(const check of r.verifiedSources)report.push(`Contrôle ciblé : ${check.finding} [Source](${check.url}). Méthode : ${check.method}.`,'');
 for(const issue of r.issues)report.push(`Point à résoudre : ${issue}`,'');
 if(r.metadataDecision)report.push('Métadonnée corrigée avec accord explicite de l’utilisateur le 13 octobre : `answer_kind: date` → `name`, sans changement des variantes. Cet accord porte uniquement sur cette métadonnée.','');
}
writeFileSync('docs/editorial/CULTURE_G_V2_GRADING_DECISIONS.md',report.join('\n')+'\n');
console.log(`92 exact before/after decisions prepared; human approvals: ${approved?92:0}; no content or remote mutation.`);
