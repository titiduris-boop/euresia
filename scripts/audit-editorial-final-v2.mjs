import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {loadContentCatalog,normalizeText} from './content/catalog-v2.mjs';
import {auditQuality} from './content/quality-gates-v2.mjs';
const entries=loadContentCatalog();
const questions=entries.flatMap(({content:n})=>n.interactions.map(q=>({...q,node:n.slug,domain:n.domain})));
const grouped=new Map();
for(const q of questions){const k=normalizeText(q.prompt);grouped.set(k,[...(grouped.get(k)||[]),q.slug]);}
const quality=auditQuality(entries.map(e=>e.content));
const branches=[['arts-culture','origin/content/mathis-300-arts-evidence-batch-20261010'],['geographie','origin/content/mathis-300-geographie-evidence-batch-20261010'],['politique-institutions','origin/content/mathis-300-institutions-depth-review-20261010']];
const mathis=[];
for(const [domain,branch] of branches){
 const files=execFileSync('git',['ls-tree','-r','--name-only',branch,'content/nodes/'+domain],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
 for(const file of files){
  const reviewed=JSON.parse(execFileSync('git',['show',branch+':'+file],{encoding:'utf8'}));
  const current=JSON.parse(readFileSync(file,'utf8'));
  const missing=(reviewed.sources||[]).filter(s=>!current.sources?.some(c=>c.url===s.url)).map(s=>s.url);
  const changes=['title','core_idea','explanation','context','why_it_matters','key_points','common_misconception'].filter(k=>JSON.stringify(reviewed[k])!==JSON.stringify(current[k]));
  if(missing.length||changes.length)mathis.push({file,branch,missingSourceUrls:missing,changedPedagogicalFields:changes});
 }
}
const report={reviewedAt:new Date().toISOString(),contentCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),scope:'Automated audit plus targeted assisted review; no human approval',nodes:entries.length,interactions:questions.length,domainCounts:entries.reduce((o,e)=>(o[e.content.domain]=(o[e.content.domain]||0)+1,o),{}),exactDuplicatePrompts:[...grouped.values()].filter(v=>v.length>1),schoolPreambles:questions.filter(q=>/Choisis la bonne réponse|Réponds par vrai ou faux|Vrai ou faux\s*:/i.test(q.prompt)).map(q=>q.slug),genericCorrections:questions.filter(q=>/Réponse attendue\s*:/i.test(q.correction)).map(q=>q.slug),qualityCounts:quality.issues.reduce((o,i)=>(o[i.severity]=(o[i.severity]||0)+1,o),{}),warnings:quality.issues.filter(i=>i.severity==='WARNING'),mathisDifferences:mathis};
report.sourceIndex=entries.map(({content:n})=>({slug:n.slug,domain:n.domain,sources:n.sources,consultationStatus:'Catalog references; not all reopened in this session'}));
writeFileSync('docs/editorial/CULTURE_G_V2_FINAL_AUDIT.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({nodes:report.nodes,interactions:report.interactions,exactDuplicatePrompts:report.exactDuplicatePrompts.length,schoolPreambles:report.schoolPreambles.length,genericCorrections:report.genericCorrections.length,qualityCounts:report.qualityCounts,mathisDifferences:mathis.length},null,2));
