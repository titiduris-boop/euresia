// V4.5 contrast audit: deterministic synthetic evidence, no database access.
import {calculateKnowledgeRatingV0,type KnowledgeRatingEvidence} from "../lib/learning/knowledge-rating-v0.ts";
import {calculateKnowledgeRatingV4} from "../lib/learning/knowledge-rating-v4.ts";
type E=KnowledgeRatingEvidence;
const node=(domain:string,i:number,difficulty:number,mastery:number,confidence=.8):E=>({domainId:domain,knowledgeNodeId:domain+"-"+i,baseDifficulty:difficulty,mastery,confidence,importance:3});
const cases:{label:string;before:E[];after:E[];question:string}[]=[];
const base=Array.from({length:8},(_,i)=>node("science",i,2,.7));
cases.push({label:"repeat-success",before:base,after:[...base,...Array.from({length:8},(_,i)=>node("science",i,2,.9))],question:"Does repeated successful practice on the same nodes alter visible mastery?"});
cases.push({label:"new-knowledge-success",before:base,after:[...base,node("science",8,2,.95)],question:"Does learning a new distinct node reward progress?"});
cases.push({label:"one-isolated-error",before:base,after:[...base.slice(0,7),node("science",7,2,.4)],question:"How large is the penalty for an isolated failed knowledge state?"});
cases.push({label:"more-difficult-success",before:base,after:[...base,node("science",8,4,.9)],question:"How strongly does a challenging success affect estimated ability?"});
cases.push({label:"low-confidence-revision",before:base.map(x=>({...x,confidence:.2})),after:base.map(x=>({...x,confidence:.8})),question:"Can confidence growth alone change the visible rating?"});
const history=Array.from({length:8},(_,i)=>node("history",i,4,.85));
cases.push({label:"other-domain-added",before:base,after:[...base,...history],question:"Can adding an independent domain change global rating?"});
cases.push({label:"other-domain-weakened",before:[...base,...history],after:[...base,...history.map(x=>({...x,mastery:.3}))],question:"How does a drop in another domain affect global but not science rating?"});
const round=(n:number|null)=>n===null?null:Math.round(n*100)/100;
const output=cases.map(c=>{
 const oldBefore=calculateKnowledgeRatingV0({evidence:c.before}),oldAfter=calculateKnowledgeRatingV0({evidence:c.after});
 const newBefore=calculateKnowledgeRatingV4(c.before),newAfter=calculateKnowledgeRatingV4(c.after);
 const getOld=(x:typeof oldBefore)=>x.domains.find(d=>d.domainId==="science")?.rating??null;
 const getNew=(x:typeof newBefore)=>x.domains.find(d=>d.domainId==="science")?.masteryScore??null;
 const delta=(a:number|null,b:number|null)=>a===null||b===null?null:round(b-a);
 return {scenario:c.label,question:c.question,legacyDomainDelta:delta(getOld(oldBefore),getOld(oldAfter)),v4DomainDelta:delta(getNew(newBefore),getNew(newAfter)),legacyGlobalDelta:delta(oldBefore.global?.rating??null,oldAfter.global?.rating??null),v4GlobalDelta:delta(newBefore.global?.masteryScore??null,newAfter.global?.masteryScore??null)};
});
for(const line of output)console.log(JSON.stringify(line));
const domainAddition=output.find(x=>x.scenario==="other-domain-added");
if(domainAddition?.v4DomainDelta!==0||domainAddition.legacyDomainDelta!==0)throw new Error("Cross-domain isolation broken");
console.log("V4.5 comparative synthetic report generated; calibration decision still required");
