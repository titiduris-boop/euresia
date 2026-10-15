// Read-only orchestration for V4 candidate experimentation.
// No Supabase, no writing ratings, no XP mutations.
import {calculateKnowledgeRatingV0,type KnowledgeRatingEvidence} from "./knowledge-rating-v0.ts";
import {calculateKnowledgeRatingV4} from "./knowledge-rating-v4.ts";
import {pickDifficultyV4} from "./adaptive-difficulty-v4.ts";
import {recommendReviewsV4,type ReviewEvidenceV4} from "./review-recommendations-v4.ts";
import {explainV4Progress} from "./progression-feedback-v4.ts";

export type V4SessionPreviewInput={
  domainId:string;domainLabel:string;
  before:readonly KnowledgeRatingEvidence[];
  after:readonly KnowledgeRatingEvidence[];
  reviews:readonly ReviewEvidenceV4[];
  recentAnswers:readonly boolean[];
  availableDifficulties:readonly number[];
  lastDifficulty:number;sessionIndex:number;
  now:string;answered:number;correct:number;
};
export function previewV4Session(input:V4SessionPreviewInput){
 const oldBefore=calculateKnowledgeRatingV0({evidence:[...input.before]});
 const oldAfter=calculateKnowledgeRatingV0({evidence:[...input.after]});
 const before=calculateKnowledgeRatingV4(input.before);
 const after=calculateKnowledgeRatingV4(input.after);
 const find=(domains:typeof after.domains)=>domains.find(x=>x.domainId===input.domainId);
 const prior=find(before.domains);
 const next=find(after.domains);
 const reviews=recommendReviewsV4(input.reviews,input.now,3).filter(x=>x.domainId===input.domainId);
 const adaptive=pickDifficultyV4({
  masteryScore:next?.masteryScore??null,
  reliability:next?.reliability??0,
  recentAnswers:input.recentAnswers,
  lastDifficulty:input.lastDifficulty,
  availableDifficulties:input.availableDifficulties,
  sessionIndex:input.sessionIndex
 });
 const feedback=explainV4Progress({
  domainLabel:input.domainLabel,
  previousRating:prior?.masteryScore??null,
  nextRating:next?.masteryScore??null,
  reliability:next?.reliability??0,
  correct:input.correct,answered:input.answered,
  reviewSuggestions:reviews.map(r=>r.knowledgeNodeId)
 });
 return {
  modelVersion:after.modelVersion,
  old:{before:oldBefore.domains.find(x=>x.domainId===input.domainId)?.rating??null,after:oldAfter.domains.find(x=>x.domainId===input.domainId)?.rating??null},
  next:{before:prior?.masteryScore??null,after:next?.masteryScore??null,reliability:next?.reliability??0,distinctKnowledge:next?.distinctKnowledge??0},
  adaptive,feedback,reviews
 };
}
