// V4 candidate 3 — global ability over OBSERVED domains only.
// The global number is explicitly provisional when domain coverage is incomplete.
// No writes, no player runtime integration.
import {calculateKnowledgeRatingV4Candidate2} from "./knowledge-rating-v4-candidate-2.ts";
import type {KnowledgeRatingEvidence} from "./knowledge-rating-v0.ts";
const round=(n:number)=>Math.round(n*100)/100;
export function calculateKnowledgeRatingV4Candidate3(evidence:readonly KnowledgeRatingEvidence[],expectedDomainCount=7){
 const base=calculateKnowledgeRatingV4Candidate2(evidence,expectedDomainCount);
 const count=Math.max(1,Math.round(expectedDomainCount));
 const domains=base.domains;
 // Do not add fictitious 300-point domains. Keep coverage and reliability separate.
 const mean=domains.length?domains.reduce((sum,d)=>sum+d.masteryScore,0)/domains.length:null;
 const global=mean===null?null:{
  masteryScore:round(mean),
  breadth:round(Math.min(1,domains.length/count)),
  reliability:round(domains.reduce((sum,d)=>sum+d.reliability,0)/domains.length),
  domainCount:domains.length,
  status:domains.length<count?"partial" as const:"all-domains-observed" as const
 };
 return {modelVersion:"v4-candidate-3" as const,domains,global};
}
