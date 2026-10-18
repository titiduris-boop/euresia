import assert from "node:assert/strict";
import {calculateKnowledgeRatingV4} from "../lib/learning/knowledge-rating-v4.ts";
import {calculateKnowledgeRatingV0, type KnowledgeRatingEvidence} from "../lib/learning/knowledge-rating-v0.ts";
import {pickDifficultyV4} from "../lib/learning/adaptive-difficulty-v4.ts";
import {explainV4Progress} from "../lib/learning/progression-feedback-v4.ts";
type Scenario={name:string;correctRate:number;knowledgeCount:number;difficulty:number;confidence:number;days:number};
const scenarios:Scenario[]=[
 {name:"beginner-regular",correctRate:.8,knowledgeCount:30,difficulty:1,confidence:.8,days:30},
 {name:"expert",correctRate:.8,knowledgeCount:50,difficulty:4,confidence:.9,days:50},
 {name:"fragile",correctRate:.35,knowledgeCount:25,difficulty:2,confidence:.7,days:25},
 {name:"specialist",correctRate:.85,knowledgeCount:45,difficulty:3,confidence:.85,days:45},
 {name:"irregular",correctRate:.5,knowledgeCount:15,difficulty:2,confidence:.45,days:45},
];
for(const scenario of scenarios){
 const evidence:KnowledgeRatingEvidence[]=[];
 const recent:boolean[]=[];
 let prev:number|null=null;
 for(let day=0;day<scenario.days;day++){
  if(scenario.name==="irregular"&&day%3!==0)continue;
  const i=evidence.length;
  if(i>=scenario.knowledgeCount)break;
  // Deterministic modular outcomes: no Math.random.
  const correct=((day*37+13)%100)/100<scenario.correctRate;
  recent.push(correct);
  evidence.push({knowledgeNodeId:"sciences-"+i,domainId:"sciences",baseDifficulty:scenario.difficulty,importance:3,mastery:correct?.85:.25,confidence:scenario.confidence});
  const v4=calculateKnowledgeRatingV4(evidence);
  const v0=calculateKnowledgeRatingV0({evidence});
  const current=v4.domains[0].masteryScore;
  assert.ok(current>=0&&current<=1000);
  assert.ok(Number.isFinite(v0.domains[0].rating));
  const adaptive=pickDifficultyV4({masteryScore:current,reliability:v4.domains[0].reliability,recentAnswers:recent,lastDifficulty:scenario.difficulty,availableDifficulties:[1,2,3,4,5],sessionIndex:day});
  assert.ok(adaptive.difficulty>=1&&adaptive.difficulty<=5);
  const feedback=explainV4Progress({domainLabel:"Sciences",previousRating:prev,nextRating:current,reliability:v4.domains[0].reliability,correct:correct?1:0,answered:1,reviewSuggestions:correct?[]:["Question à consolider"]});
  assert.ok(feedback.summary.length>0&&feedback.nextStep.length>0);
  prev=current;
 }
 const next=calculateKnowledgeRatingV4(evidence),old=calculateKnowledgeRatingV0({evidence});
 console.log(JSON.stringify({profile:scenario.name,attempted:scenario.days,distinct:evidence.length,v0:old.domains[0]?.rating,v4:next.domains[0]?.masteryScore,reliability:next.domains[0]?.reliability}));
}
console.log("V4 longitudinal shadow checks PASS");
