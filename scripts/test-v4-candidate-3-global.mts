import assert from "node:assert/strict";
import {calculateKnowledgeRatingV4Candidate2 as c2} from "../lib/learning/knowledge-rating-v4-candidate-2.ts";
import {calculateKnowledgeRatingV4Candidate3 as c3} from "../lib/learning/knowledge-rating-v4-candidate-3.ts";
import type {KnowledgeRatingEvidence} from "../lib/learning/knowledge-rating-v0.ts";
const make=(domain:string,n:number,difficulty:number,mastery:number,confidence=.8):KnowledgeRatingEvidence[]=>Array.from({length:n},(_,i)=>({domainId:domain,knowledgeNodeId:domain+"-"+i,baseDifficulty:difficulty,mastery,confidence,importance:3}));
const science=make("science",12,4,.85),history=make("history",12,1,.6);
const one=c3(science),two=c3([...science,...history]);
assert.equal(one.domains.length,1);
assert.equal(one.global?.breadth,.14);
assert.equal(one.global?.masteryScore,one.domains[0].masteryScore,"specialist should not receive invented domain priors");
assert.equal(two.global?.domainCount,2);
assert.equal(two.domains.find(x=>x.domainId==="science")?.masteryScore,one.domains[0].masteryScore,"science score is isolated");
assert.equal(c3([...science,...history]).global?.masteryScore,two.global?.masteryScore,"determinism");
assert.equal(c3([]).global,null);
const higherConfidence=science.map(e=>({...e,confidence:.99}));
assert.equal(c3(higherConfidence).global?.masteryScore,one.global?.masteryScore,"reliability is not ability");
assert.ok(c3(higherConfidence).global!.reliability>one.global!.reliability,"confidence metric improves");
const all=Array.from({length:7},(_,i)=>make("domain-"+i,8,2,.8)).flat();
assert.equal(c3(all).global?.status,"all-domains-observed");
const profiles=[
 ["specialist",science],["generalist",all],["explorer",make("science",2,1,.8)],
 ["expert-uncertain",make("science",8,5,.9,.15)],["mixed-domains",[...science,...history]]
] as const;
for(const [profile,evidence] of profiles){
 const a=c2(evidence),b=c3(evidence);
 console.log(JSON.stringify({profile,candidate2Global:a.global?.masteryScore,candidate3ObservedGlobal:b.global?.masteryScore,coverage:b.global?.breadth,reliability:b.global?.reliability,status:b.global?.status}));
}
console.log("V4 candidate-3 observed-domain contracts PASS");
