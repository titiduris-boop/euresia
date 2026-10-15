import {ratingToTargetDifficultyV1} from './session-planner-v1.ts';
// Product cycles from POLITIQUE_ADAPTATIVE_PROPOSEE.json; no rating or XP writes.
const cycles:Record<number,readonly number[]>={1:[1,1,2],2:[1,2,2],3:[2,3,3],4:[3,4,4,3,4,5],5:[3,4,5,4,5,5]};
export function targetDifficultyV3({trustedDomainRating,previousDifficulty,recentCorrect,offset}:{
  trustedDomainRating:number|null;previousDifficulty:number;recentCorrect:boolean[];offset:number;
}) {
  const cycle=trustedDomainRating===null?[1,1,2]:cycles[ratingToTargetDifficultyV1(trustedDomainRating)];
  const planned=cycle[Math.max(0,Math.floor(offset))%cycle.length];
  const previous=Number.isFinite(previousDifficulty)?Math.max(1,Math.min(5,previousDifficulty)):1;
  const ease=recentCorrect.slice(-3).filter(ok=>!ok).length>=2?1:0;
  return Math.max(1,Math.min(planned,previous+1)-ease) as 1|2|3|4|5;
}

/**
 * Avoid trapping a beginner in a domain with only one or two complete
 * beginner missions. Never relax for a new player; after two completed
 * missions in that same domain, a sparse pool may open one adjacent level.
 * Missing/trustless KR is capped at difficulty 3, independently of global KR.
 */
export function adaptiveMissionCeilingV3({target,eligibleCount,completedInDomain,trustedDomainRating}:{
  target:1|2|3|4|5;eligibleCount:number;completedInDomain:number;trustedDomainRating:number|null;
}):1|2|3|4|5 {
  if(eligibleCount>=3 || completedInDomain<2)return target;
  const maximum=trustedDomainRating===null?3:5;
  return Math.min(maximum,target+1) as 1|2|3|4|5;
}
