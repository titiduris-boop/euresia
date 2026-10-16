/**
 * Aggregate-only descriptive audit: NO database or network access.
 * Not an ability calibration: responses are repeated, cohorts have different
 * backgrounds and exposure, and individual theta cannot be inferred here.
 */
import assert from "node:assert/strict";
import {readFileSync, mkdirSync, writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {candidate4ExpectedSuccess} from "../lib/learning/knowledge-rating-v4-candidate-4.ts";
import {CANDIDATE4_GUARDED_CONFIG} from "../lib/learning/knowledge-rating-v4-candidate-4-config.ts";

type Format = "qcm" | "true_false" | "short_answer";
type Cell = {format:Format; attempts:number; correct:number; difficulty?:number; phase?:string};
type Snapshot = {observedOn:string;containsIndividualRecords:boolean;totals:{attempts:number;players:number;firstKnowledgeObservations:number;repeatKnowledgeObservations:number;repeatExactQuestions:number;missingContentReleaseId:number;missingPresentationId:number};phaseByFormat:Cell[];difficultyByFormat:Cell[]};
const source = resolve("reports", "V491_AGGREGATS_LECTURE_SEULE_2026-10-16.json");
const data = JSON.parse(readFileSync(source,"utf8")) as Snapshot;
assert.equal(data.containsIndividualRecords,false,"Never load raw player data into the calibration report");
assert.ok(Number.isInteger(data.totals.attempts)&&data.totals.attempts>=0);
assert.equal(data.phaseByFormat.reduce((s,c)=>s+c.attempts,0),data.totals.attempts);
assert.equal(data.difficultyByFormat.reduce((s,c)=>s+c.attempts,0),data.totals.attempts);
assert.equal(data.totals.firstKnowledgeObservations+data.totals.repeatKnowledgeObservations,data.totals.attempts);
for(const cell of [...data.phaseByFormat,...data.difficultyByFormat]){
 assert.ok(Number.isInteger(cell.attempts)&&Number.isInteger(cell.correct)&&cell.correct>=0&&cell.correct<=cell.attempts);
}
// Wilson is a descriptive interval under an i.i.d. binomial assumption, which
// repeated answers violate. Use it to flag uncertainty, never for rollout gates.
function wilson(correct:number,n:number):[number,number]{
 if(n===0)return [0,1];
 const z=1.96,p=correct/n,z2=z*z;
 const mid=(p+z2/(2*n))/(1+z2/n);
 const half=z*Math.sqrt(p*(1-p)/n+z2/(4*n*n))/(1+z2/n);
 return [Math.max(0,mid-half),Math.min(1,mid+half)];
}
const pct=(v:number)=>`${(100*v).toFixed(1)} %`;
function rows(cells:Cell[], mode:"phase"|"difficulty"){
 return cells.map(c=>{
   const label=mode==="phase" ? `${c.phase} / ${c.format}` : `${c.format} / ${c.difficulty}`;
   if(c.attempts<15) return `| ${label} | ${c.attempts} | non publié (n<15) | — |`;
   const [lo,hi]=wilson(c.correct,c.attempts);
   return `| ${label} | ${c.attempts} | ${pct(c.correct/c.attempts)} | ${pct(lo)} – ${pct(hi)} |`;
 });
}
const total=data.totals;
const lines=[
 `# Audit descriptif V4.9.1 — ${data.observedOn}`,
 "",
 "> Agrégats extraits en lecture seule ; aucune donnée individuelle incluse. Les taux et intervalles ne constituent PAS une validation IRT, une calibration du niveau des joueurs ou une preuve de causalité.",
 "",
 `**${total.attempts} tentatives** sur ${total.players} comptes ; ${total.repeatKnowledgeObservations} observations de connaissances déjà rencontrées (${pct(total.repeatKnowledgeObservations/total.attempts)}).`,
 `**${total.missingContentReleaseId} / ${total.attempts}** sans identifiant de version de contenu, **${total.missingPresentationId}** sans présentation : replay exact impossible sans enrichissement de nouveaux événements.`,
 "",
 "## Contexte observé (pas contexte pédagogique garanti)",
 "",
 "| Phase / format | Réponses | Réussite observée | Intervalle Wilson descriptif 95 % |",
 "| --- | ---: | ---: | ---: |",
 ...rows(data.phaseByFormat,"phase"),
 "",
 "## Difficulté éditoriale et format",
 "",
 "| Format / difficulté | Réponses | Réussite observée | Intervalle Wilson descriptif 95 % |",
 "| --- | ---: | ---: | ---: |",
 ...rows(data.difficultyByFormat,"difficulty"),
 "",
 "## Comparaison illustrative de la formule — NON calibrée",
 "",
 "Valeurs P calculées avec **theta hypothétique = 500**, contrairement aux taux ci-dessus calculés sur des joueurs de capacités inconnues. Les groupes ne sont donc pas comparables statistiquement.",
 "",
 "| Format / difficulté 2 | P hypothétique à theta 500 |",
 "| --- | ---: |",
 ...(["qcm","true_false","short_answer"] as const).map(f=>`| ${f} | ${pct(candidate4ExpectedSuccess(500,2,f,f==="qcm"?4:undefined,CANDIDATE4_GUARDED_CONFIG))} |`),
 "",
 "## Décisions autorisées / non autorisées",
 "",
 "- **OK :** tester un amortissement des répétitions et un plafond par session sur données entièrement synthétiques, en gardant les paramètres versionnés.",
 "- **Non :** régler des ancres définitives en comparant ces taux à une prédiction à theta 500 ; les cohortes, formats et questions ne sont pas interchangeables.",
 "- **Non :** rejouer les 476 réponses comme des événements exacts : versions, présentations, choix proposés et contexte pédagogique complet peuvent manquer.",
 "- **À prévoir :** enregistrer sur les NOUVEAUX événements un contexte attesté, une version de contenu, une définition/optionCount immuable et une identité d'interaction/version stable, après revue sécurité et RLS.",
 "- **À mesurer :** stabilité par joueur et connaissance distincte, qualité des distracteurs, justesse de correction des réponses courtes, biais selon l'onboarding et les missions, calibration sur hold-out avant rollout.",
 "",
 "Les intervalles Wilson ne sont ici qu'une indication de taille d'échantillon ; les répétitions au sein des mêmes joueurs et items violent leur hypothèse d'indépendance.",
 "",
].join("\n");
console.log(lines);
if(process.argv.includes("--write-report")){
 const folder=resolve("reports","v4-c4-stability"); mkdirSync(folder,{recursive:true});
 writeFileSync(resolve(folder,"audit-agregats.md"),lines);
 console.log(`Rapport créé : ${resolve(folder,"audit-agregats.md")}`);
}
