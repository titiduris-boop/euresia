import assert from "node:assert/strict";
import {recommendReviewsV4} from "../lib/learning/review-recommendations-v4.ts";
const now="2026-10-15T12:00:00.000Z";
const items=[
 {knowledgeNodeId:"strong",domainId:"science",mastery:.95,confidence:.9,lastSeenAt:now,nextReviewAt:"2026-10-25T12:00:00Z",failedReviews:0,successfulReviews:4},
 {knowledgeNodeId:"due",domainId:"science",mastery:.6,confidence:.8,lastSeenAt:now,nextReviewAt:"2026-10-10T12:00:00Z",failedReviews:1,successfulReviews:1},
 {knowledgeNodeId:"fragile",domainId:"history",mastery:.25,confidence:.65,lastSeenAt:now,nextReviewAt:null,failedReviews:3,successfulReviews:0},
 {knowledgeNodeId:"unknown",domainId:"science",mastery:.75,confidence:.2,lastSeenAt:null,nextReviewAt:null,failedReviews:0,successfulReviews:0}
];
const result=recommendReviewsV4(items,now,3);
assert.equal(result.length,3);
assert.ok(result.every(x=>x.knowledgeNodeId!=="strong"));
assert.equal(result[0].knowledgeNodeId,"fragile");
assert.equal(result.find(x=>x.knowledgeNodeId==="due")?.reason,"due");
assert.equal(result.find(x=>x.knowledgeNodeId==="unknown")?.reason,"uncertain");
assert.deepEqual(result,recommendReviewsV4(items,now,3));
assert.equal(recommendReviewsV4(items,now,0).length,0);
console.log("V4 targeted review tests PASS");
