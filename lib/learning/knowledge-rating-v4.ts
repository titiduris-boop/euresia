// Eurésia V4 — deterministic, read-only candidate; NO production writes.
// User XP is deliberately not part of this model.
import type {KnowledgeRatingEvidence} from "./knowledge-rating-v0.ts";
const clamp=(v:number,min=0,max=1)=>Math.max(min,Math.min(max,v));
const round=(v:number)=>Math.round(v*100)/100;
export type V4Domain={domainId:string;masteryScore:number;reliability:number;distinctKnowledge:number;status:"provisional"|"established";details:{knowledgeNodeId:string;contribution:number;weight:number}[]};
export type V4Result={modelVersion:"v4-candidate-1";domains:V4Domain[];global:{masteryScore:number;reliability:number;breadth:number;balance:number}|null};
export function calculateKnowledgeRatingV4(evidence:readonly KnowledgeRatingEvidence[], expectedDomainCount=7):V4Result{
 const unique=new Map<string,KnowledgeRatingEvidence>();
 for(const e of evidence) {
  if(!e.knowledgeNodeId||!e.domainId||![e.baseDifficulty,e.importance,e.mastery,e.confidence].every(Number.isFinite))continue;
  // Each knowledge node is an independent signal; later state replaces earlier state.
  unique.set(e.knowledgeNodeId,e);
 }
 const groups=new Map<string,KnowledgeRatingEvidence[]>();
 for(const e of unique.values())groups.set(e.domainId,[...(groups.get(e.domainId)??[]),e]);
 const domains=[...groups.entries()].map(([domainId,items])=>{
  const details=items.map(e=>{
   const difficulty=clamp(Math.round(e.baseDifficulty),1,5);
   // Keep the existing difficulty anchors comparable with V0, but soften
   // the cliff between confidence and ability.
   const anchored=300+(difficulty-1)*150+(clamp(e.mastery)-0.7)*300;
   const contribution=clamp(anchored/1000)*1000;
   const weight=(0.6+0.4*clamp(e.confidence))*(0.85+0.15*clamp(e.importance,1,5)/5);
   return {knowledgeNodeId:e.knowledgeNodeId,contribution:round(contribution),weight};
  });
  const sum=details.reduce((t,v)=>t+v.contribution*v.weight,0);
  const weight=details.reduce((t,v)=>t+v.weight,0);
  const raw=weight?sum/weight:300;
  const meanConfidence=items.reduce((t,e)=>t+clamp(e.confidence),0)/items.length;
  const reliability=clamp(meanConfidence*(1-Math.exp(-items.length/5)));
  // Reporting conservatism: a provisional estimate is pulled towards prior.
  // Score, breadth, reliability stay separate, rather than penalizing global
  // ability based on dispersion across unrelated domains.
  const trust=Math.sqrt(reliability);
  const masteryScore=round(clamp((300+trust*(raw-300))/1000)*1000);
  return {domainId,masteryScore,reliability:round(reliability),distinctKnowledge:items.length,status:items.length>=8&&reliability>=0.6?"established" as const:"provisional" as const,details};
 }).sort((a,b)=>a.domainId.localeCompare(b.domainId));
 const avg=domains.length?domains.reduce((t,d)=>t+d.masteryScore,0)/domains.length:0;
 const avgReliability=domains.length?domains.reduce((t,d)=>t+d.reliability,0)/domains.length:0;
 const breadth=clamp(domains.length/Math.max(1,expectedDomainCount));
 const global=domains.length?{masteryScore:round(avg),reliability:round(avgReliability*breadth),breadth:round(breadth),balance:round(1-Math.sqrt(domains.reduce((t,d)=>t+(d.masteryScore-avg)**2,0)/domains.length)/1000)}:null;
 return {modelVersion:"v4-candidate-1",domains,global};
}
