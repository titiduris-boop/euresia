// V4 spaced-review recommendation — pure, conservative, non-persistent.
export type ReviewEvidenceV4={
 knowledgeNodeId:string;domainId:string;mastery:number;confidence:number;
 lastSeenAt:string|null;nextReviewAt:string|null;failedReviews:number;successfulReviews:number;
};
export type ReviewRecommendationV4={knowledgeNodeId:string;domainId:string;reason:"due"|"fragile"|"uncertain";priority:number};
const valid=(v:string|null)=>v===null?null:Number.isFinite(Date.parse(v))?Date.parse(v):null;
export function recommendReviewsV4(items:readonly ReviewEvidenceV4[],nowIso:string,max=3):ReviewRecommendationV4[]{
 const now=Date.parse(nowIso);if(!Number.isFinite(now))throw new Error("Invalid reference date");
 const result=new Map<string,ReviewRecommendationV4>();
 for(const e of items){
  if(!e.knowledgeNodeId||!e.domainId)continue;
  const due=valid(e.nextReviewAt);
  const isDue=due!==null&&due<=now;
  const mastery=Math.max(0,Math.min(1,e.mastery));
  const confidence=Math.max(0,Math.min(1,e.confidence));
  const fragile=mastery<.6;
  const uncertain=confidence<.4;
  if(!isDue&&!fragile&&!uncertain)continue;
  const priority=(isDue?4:0)+(1-mastery)*3+(1-confidence)*2+Math.min(4,Math.max(0,e.failedReviews))*1.5;
  const recommendation={knowledgeNodeId:e.knowledgeNodeId,domainId:e.domainId,reason:isDue?"due" as const:fragile?"fragile" as const:"uncertain" as const,priority:Math.round(priority*100)/100};
  const existing=result.get(e.knowledgeNodeId);
  if(!existing||recommendation.priority>existing.priority)result.set(e.knowledgeNodeId,recommendation);
 }
 return [...result.values()].sort((a,b)=>b.priority-a.priority||a.knowledgeNodeId.localeCompare(b.knowledgeNodeId)).slice(0,Math.max(0,Math.floor(max)));
}
