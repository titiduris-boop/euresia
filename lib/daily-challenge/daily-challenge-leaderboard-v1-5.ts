import { projectYesterdayLeaderboardV13, type YesterdayLeaderboardV13 } from "./daily-challenge-leaderboard-model-v1-3";

/** Time is server-stamped elapsed wall time from START to last answer, including
 * breaks and network latency. It is never a user-supplied stopwatch.
 */
export type TimedLeaderboardRowV15=YesterdayLeaderboardV13["top"][number] & {elapsedSeconds:number|null};
export type YesterdayTimedLeaderboardV15=Omit<YesterdayLeaderboardV13,"top"|"personal"> & {
  mode:"score-time";
  top:TimedLeaderboardRowV15[];
  personal:(TimedLeaderboardRowV15 & {inTopTen:boolean})|null;
};
function elapsed(value:unknown):number|null{
  if(value===null)return null;
  if(!Number.isInteger(value)||typeof value!=="number"||value<1||value>2147483647)
    throw new Error("Invalid leaderboard elapsed time");
  return value;
}
function record(input:unknown):Record<string,unknown>{
  if(!input||typeof input!=="object"||Array.isArray(input))throw new Error("Invalid leaderboard payload");
  return input as Record<string,unknown>;
}
export function projectYesterdayTimedLeaderboardV15(input:unknown,expectedDate:string):YesterdayTimedLeaderboardV15{
  const safe=projectYesterdayLeaderboardV13(input,expectedDate);
  const raw=record(input),rawTop=raw.top as unknown[];
  return {
    ...safe,mode:"score-time",
    top:safe.top.map((row,index)=>({...row,elapsedSeconds:elapsed(record(rawTop[index]).elapsedSeconds)})),
    personal:safe.personal===null?null:{
      ...safe.personal,elapsedSeconds:elapsed(record(raw.personal).elapsedSeconds),
    },
  };
}
export function timedLeaderboardEnabledV15(env:{flag?:string;vercelEnv?:string}):boolean{
  return env.flag==="1"&&(env.vercelEnv==="preview"||env.vercelEnv==="production");
}
export function formatElapsedSecondsV15(value:number|null):string{
  if(value===null)return "Non mesuré";
  if(!Number.isInteger(value)||value<1)return "Non mesuré";
  const seconds=value%60, minutes=Math.floor(value/60)%60, hours=Math.floor(value/3600);
  const two=(part:number)=>String(part).padStart(2,"0");
  return hours>0?`${hours}:${two(minutes)}:${two(seconds)}`:`${minutes}:${two(seconds)}`;
}
