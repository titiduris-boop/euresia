// V4 candidate 2: ability is independent of confidence and breadth.
// Pure evaluation only; NEVER wired to production scores.
import type {KnowledgeRatingEvidence} from "./knowledge-rating-v0.ts";
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
const round=(n:number)=>Math.round(n*100)/100;
export type RatingV4C2={domainId:string;masteryScore:number;reliability:number;distinctKnowledge:number;status:"provisional"|"established"};
export function calculateKnowledgeRatingV4Candidate2(evidence:readonly KnowledgeRatingEvidence[],expectedDomainCount=7){
 const unique=new Map<string,KnowledgeRatingEvidence>();
 for(const e of evidence){
  if(!e.domainId||!e.knowledgeNodeId||![e.baseDifficulty,e.importance,e.mastery,e.confidence].every(Number.isFinite))continue;
  unique.set(e.knowledgeNodeId,e);
 }
 const grouped=new Map<string,KnowledgeRatingEvidence[]>();
 for(const e of unique.values())grouped.set(e.domainId,[...(grouped.get(e.domainId)??[]),e]);
 const domains:RatingV4C2[]=[...grouped.entries()].map(([domainId,items])=>{
  // Fixed, confidence-independent importance weights. Difficulty matters, 
  // but a harder question cannot swamp many distinct known facts.
  const contributions=items.map(e=>({
   value:clamp((300+(clamp(Math.round(e.baseDifficulty),1,5)-1)*150+(clamp(e.mastery)-.7)*300)/1000)*1000,
   weight:.8+.2*(clamp(e.importance,1,5)-1)/4
  }));
  const sum=contributions.reduce((a,e)=>a+e.value*e.weight,0);
  const w=contributions.reduce((a,e)=>a+e.weight,0);
  const reliability=clamp((items.reduce((a,e)=>a+clamp(e.confidence),0)/items.length)*(1-Math.exp(-items.length/5)));
  return {domainId,masteryScore:round(sum/w),reliability:round(reliability),distinctKnowledge:items.length,status:items.length>=8&&reliability>=.6?"established" as const:"provisional" as const};
 }).sort((a,b)=>a.domainId.localeCompare(b.domainId));
 // A neutral 300-point prior for unobserved domains prevents a large jump
 // when a new domain is discovered. Breadth is still exposed separately.
 const count=Math.max(1,Math.round(expectedDomainCount));
 const global=domains.length?{
  masteryScore:round((domains.reduce((s,d)=>s+d.masteryScore,0)+Math.max(0,count-domains.length)*300)/Math.max(count,domains.length)),
  breadth:round(clamp(domains.length/count)),
  reliability:round(domains.reduce((s,d)=>s+d.reliability,0)/count)
 }:null;
 return {modelVersion:"v4-candidate-2" as const,domains,global};
}
