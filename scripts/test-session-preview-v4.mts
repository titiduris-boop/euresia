import assert from "node:assert/strict";
import {previewV4Session} from "../lib/learning/session-preview-v4.ts";
import type {KnowledgeRatingEvidence} from "../lib/learning/knowledge-rating-v0.ts";
const baseline:KnowledgeRatingEvidence[]=Array.from({length:7},(_,i)=>({knowledgeNodeId:"science-"+i,domainId:"science",baseDifficulty:2,importance:3,mastery:.65,confidence:.7}));
const after=[...baseline,{knowledgeNodeId:"science-7",domainId:"science",baseDifficulty:2,importance:3,mastery:.9,confidence:.8}];
const input={domainId:"science",domainLabel:"Sciences",before:baseline,after,
 reviews:[{knowledgeNodeId:"science-0",domainId:"science",mastery:.3,confidence:.4,lastSeenAt:null,nextReviewAt:"2026-10-01T00:00:00Z",failedReviews:2,successfulReviews:0}],
 recentAnswers:[true,true,true],availableDifficulties:[1,2,3,4,5],lastDifficulty:2,sessionIndex:2,now:"2026-10-15T12:00:00Z",answered:3,correct:3};
const snapshot=JSON.stringify(input);
const result=previewV4Session(input);
assert.equal(result.modelVersion,"v4-candidate-1");
assert.ok(result.next.after!==null&&result.next.before!==null);
assert.ok(result.next.after>=result.next.before,"added correct distinct knowledge must not lower this candidate");
assert.equal(result.next.distinctKnowledge,8);
assert.equal(result.reviews.length,1);
assert.equal(result.reviews[0].reason,"due");
assert.ok(result.feedback.summary.length>0);
assert.ok(result.adaptive.difficulty>=1&&result.adaptive.difficulty<=3);
assert.deepEqual(previewV4Session(input),result,"reproducibility");
assert.equal(JSON.stringify(input),snapshot,"no input mutation");
console.log("V4 full session preview contract PASS");
