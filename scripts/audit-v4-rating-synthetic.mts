// V4.0 read-only synthetic audit. Does not connect to Supabase.
import {calculateKnowledgeRatingV0, type KnowledgeRatingEvidence} from "../lib/learning/knowledge-rating-v0.ts";
type Spec={label:string;nodes:number;difficulty:number;mastery:number;confidence:number;domain:string};
const specs:Spec[]=[
 {label:"novice-1-node",nodes:1,difficulty:1,mastery:0.9,confidence:0.5,domain:"sciences"},
 {label:"novice-8-nodes",nodes:8,difficulty:1,mastery:0.9,confidence:0.75,domain:"sciences"},
 {label:"expert-8-nodes",nodes:8,difficulty:4,mastery:0.9,confidence:0.75,domain:"sciences"},
 {label:"fragile-8-nodes",nodes:8,difficulty:2,mastery:0.35,confidence:0.75,domain:"sciences"},
 {label:"expert-low-confidence",nodes:8,difficulty:4,mastery:0.9,confidence:0.1,domain:"sciences"},
];
function evidence(spec:Spec):KnowledgeRatingEvidence[]{
 return Array.from({length:spec.nodes},(_,i)=>({knowledgeNodeId:spec.domain+"-"+i,domainId:spec.domain,baseDifficulty:spec.difficulty,importance:3,mastery:spec.mastery,confidence:spec.confidence}));
}
for(const spec of specs){
 const result=calculateKnowledgeRatingV0({evidence:evidence(spec)});
 const d=result.domains[0];
 if(!d||!Number.isFinite(d.rating)||d.rating<0||d.rating>1000)throw new Error("Invalid result: "+spec.label);
 console.log(JSON.stringify({case:spec.label,domainKR:d.rating,globalKR:result.global?.rating,confidence:d.confidence,evidence:d.evidenceCount,status:d.estimateStatus}));
}
const original=evidence(specs[1]);
const duplicated=calculateKnowledgeRatingV0({evidence:[...original,...original]});
const single=calculateKnowledgeRatingV0({evidence:original});
if(duplicated.domains[0].rating!==single.domains[0].rating||duplicated.domains[0].evidenceCount!==single.domains[0].evidenceCount)throw new Error("Distinct-knowledge invariant failed");
const domainA=evidence({...specs[1],domain:"sciences"});
const domainB=evidence({...specs[3],domain:"history"});
const first=calculateKnowledgeRatingV0({evidence:[...domainA,...domainB]});
const altered=calculateKnowledgeRatingV0({evidence:[...domainA,...evidence({...specs[2],domain:"history"})]});
const sciences=(r:typeof first)=>r.domains.find(x=>x.domainId==="sciences")?.rating;
if(sciences(first)!==sciences(altered))throw new Error("Domain isolation invariant failed");
console.log(JSON.stringify({invariants:"PASS",checks:["distinct knowledge deduplication","domain isolation"]}));
