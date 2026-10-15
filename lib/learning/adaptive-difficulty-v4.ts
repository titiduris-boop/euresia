// Pure V4 adaptive challenge policy. Not connected to live mission selection.
type Difficulty=1|2|3|4|5;
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
export type V4AdaptiveContext={masteryScore:number|null;reliability:number;recentAnswers:readonly boolean[];lastDifficulty:number;availableDifficulties:readonly number[];sessionIndex:number};
export type V4AdaptiveDecision={difficulty:Difficulty;reason:"consolidation"|"challenge"|"progression"|"availability";recommended:number;successRate:number|null};
export function pickDifficultyV4(c:V4AdaptiveContext):V4AdaptiveDecision{
 const recent=c.recentAnswers.slice(-5);
 const successRate=recent.length?recent.filter(Boolean).length/recent.length:null;
 const base=c.masteryScore===null||c.reliability<.35?1:clamp(Math.round((c.masteryScore-300)/150)+1,1,5);
 // Adapt around the last level without uncontrolled jumps; difficulty stays
 // low until sufficient distinct evidence makes a confident estimate possible.
 const delta=recent.length>=3&&successRate!==null?(successRate>=.8?1:successRate<=.4?-1:0):0;
 const unbounded=clamp(base+delta,1,5);
 const previous=clamp(Number.isFinite(c.lastDifficulty)?Math.round(c.lastDifficulty):1,1,5);
 // Never skip more than one difficulty tier between consecutive missions.
 const target=clamp(unbounded,previous-1,previous+1);
 // Every 4th session invites consolidation, rather than endless escalation.
 const recommended=clamp(c.sessionIndex>0&&c.sessionIndex%4===0?target-1:target,1,5);
 const available=[...new Set(c.availableDifficulties.filter(n=>Number.isInteger(n)&&n>=1&&n<=5))];
 if(!available.length)throw new Error("No playable difficulty available");
 const gradual=available.filter(d=>Math.abs(d-previous)<=1);
 const candidates=gradual.length?gradual:available;
 const difficulty=candidates.sort((a,b)=>Math.abs(a-recommended)-Math.abs(b-recommended)||a-b)[0] as Difficulty;
 const reason=difficulty!==recommended?"availability":recommended<target?"consolidation":delta>0?"challenge":"progression";
 return {difficulty,reason,recommended,successRate};
}
