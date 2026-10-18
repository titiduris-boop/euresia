import assert from "node:assert/strict";
import {calculateKnowledgeRatingV0,type KnowledgeRatingEvidence} from "../lib/learning/knowledge-rating-v0.ts";
import {calculateKnowledgeRatingV4} from "../lib/learning/knowledge-rating-v4.ts";
import {calculateKnowledgeRatingV4Candidate2 as v42} from "../lib/learning/knowledge-rating-v4-candidate-2.ts";
const mk=(domain:string,n:number,mastery:number,difficulty=2,confidence=.8):KnowledgeRatingEvidence[]=>Array.from({length:n},(_,i)=>({domainId:domain,knowledgeNodeId:domain+"-"+i,baseDifficulty:difficulty,importance:3,mastery,confidence}));
const base=mk("science",8,.7);
const cases=[
 {name:"repeat-success",before:base,after:mk("science",8,.9)},
 {name:"new-node-success",before:base,after:[...base,...mk("science-new",1,.95).map(e=>({...e,domainId:"science"}))]},
 {name:"isolated-error",before:base,after:[...base.slice(0,7),{...base[7],mastery:.4}]},
 {name:"difficult-success",before:base,after:[...base,{...mk("new",1,.9,4)[0],domainId:"science"}]},
 {name:"confidence-only",before:mk("science",8,.7,2,.2),after:mk("science",8,.7,2,.8)},
 {name:"new-domain",before:base,after:[...base,...mk("history",8,.85,4)]},
 {name:"other-domain-weaker",before:[...base,...mk("history",8,.85,4)],after:[...base,...mk("history",8,.3,4)]}
];
const delta=(a:number|null,b:number|null)=>a===null||b===null?null:Math.round((b-a)*100)/100;
for(const test of cases){
 const f=(e:KnowledgeRatingEvidence[])=>{
  const old=calculateKnowledgeRatingV0({evidence:e}),v1=calculateKnowledgeRatingV4(e),v2=v42(e);
  return {oldDomain:old.domains.find(d=>d.domainId==="science")?.rating??null,oldGlobal:old.global?.rating??null,
   c1Domain:v1.domains.find(d=>d.domainId==="science")?.masteryScore??null,c1Global:v1.global?.masteryScore??null,
   c2Domain:v2.domains.find(d=>d.domainId==="science")?.masteryScore??null,c2Global:v2.global?.masteryScore??null};
 };
 const a=f(test.before),b=f(test.after);
 const result={scenario:test.name,legacyDomain:delta(a.oldDomain,b.oldDomain),candidate1Domain:delta(a.c1Domain,b.c1Domain),candidate2Domain:delta(a.c2Domain,b.c2Domain),legacyGlobal:delta(a.oldGlobal,b.oldGlobal),candidate1Global:delta(a.c1Global,b.c1Global),candidate2Global:delta(a.c2Global,b.c2Global)};
 if(test.name==="confidence-only")assert.equal(result.candidate2Domain,0,"confidence must not change domain ability");
 if(test.name==="other-domain-weaker"||test.name==="new-domain")assert.equal(result.candidate2Domain,0,"isolate domains");
 assert.ok(b.c2Domain!==null&&Number.isFinite(b.c2Domain));
 console.log(JSON.stringify(result));
}
assert.deepEqual(v42(base),v42([...base,...base]),"deduplicate nodes");
assert.deepEqual(v42(base),v42(base),"deterministic");
console.log("V4 candidate-2 contrast contracts PASS");
