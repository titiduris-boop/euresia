import assert from "node:assert/strict";
import {calculateKnowledgeRatingV4} from "../lib/learning/knowledge-rating-v4.ts";
import {calculateKnowledgeRatingV0,type KnowledgeRatingEvidence} from "../lib/learning/knowledge-rating-v0.ts";
const profiles=[
 ["newcomer",1,1,.75,.4],["beginner",8,1,.85,.7],["advanced",12,4,.85,.8],
 ["struggling",8,2,.3,.7],["uncertain",8,4,.85,.1],["expert",20,5,.9,.95]
] as const;
function make(domain:string,n:number,d:number,m:number,c:number):KnowledgeRatingEvidence[]{
 return Array.from({length:n},(_,i)=>({knowledgeNodeId:domain+"-"+i,domainId:domain,baseDifficulty:d,mastery:m,confidence:c,importance:3}));
}
for(const [name,n,d,m,c] of profiles){
 const evidence=make("sciences",n,d,m,c);
 const old=calculateKnowledgeRatingV0({evidence});
 const next=calculateKnowledgeRatingV4(evidence);
 assert.ok(next.domains[0].masteryScore>=0&&next.domains[0].masteryScore<=1000);
 assert.ok(next.domains[0].reliability>=0&&next.domains[0].reliability<=1);
 console.log(JSON.stringify({profile:name,v0:old.domains[0].rating,v4:next.domains[0].masteryScore,reliability:next.domains[0].reliability}));
}
const a=make("sciences",8,2,.7,.8),b=make("history",8,4,.8,.8);
const first=calculateKnowledgeRatingV4([...a,...b]);
const changed=calculateKnowledgeRatingV4([...a,...make("history",8,1,.3,.8)]);
assert.equal(first.domains.find(d=>d.domainId==="sciences")?.masteryScore,changed.domains.find(d=>d.domainId==="sciences")?.masteryScore,"independent domains");
assert.deepEqual(calculateKnowledgeRatingV4([...a,...a]),calculateKnowledgeRatingV4(a),"no double counting");
assert.deepEqual(calculateKnowledgeRatingV4([...a,...b]),calculateKnowledgeRatingV4([...a,...b]),"determinism");
assert.equal(calculateKnowledgeRatingV4([]).global,null,"no evidence");
const low=calculateKnowledgeRatingV4(make("sciences",8,2,.35,.8)).domains[0].masteryScore;
const high=calculateKnowledgeRatingV4(make("sciences",8,2,.85,.8)).domains[0].masteryScore;
assert.ok(high>low,"more mastery should improve domain rating");
console.log("V4 shadow synthetic tests PASS");
