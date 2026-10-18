import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";

// Exercise the old ten badge contracts and the score-only leaderboard first.
// Their Next/image and server RPC test hooks remain available for the V1.4 view.
await import("./test-profile-badges-v1.mts");
await import("./test-daily-challenge-leaderboard-v1-3.mts");
const {buildProfileBadgesV1,buildProfileOverviewV1,PROFILE_BADGE_DEFINITIONS_V1} = await import("../lib/profile/profile-presentation-v1.ts");
const {buildProfileBadgesV14,PROFILE_BADGE_DEFINITIONS_V14,PROFILE_BADGE_CATEGORIES_V14}=await import("../lib/profile/badges-v14.ts");
const {ProfileOverviewV1}=await import("../components/profile/profile-overview-v1.tsx");
const {YesterdayLeaderboardViewV13}=await import("../components/daily-challenge/daily-challenge-leaderboard-v1-3.tsx");
const {projectYesterdayTimedLeaderboardV15,formatElapsedSecondsV15,timedLeaderboardEnabledV15}=await import("../lib/daily-challenge/daily-challenge-leaderboard-v1-5.ts");
const {projectYesterdayLeaderboardV13}=await import("../lib/daily-challenge/daily-challenge-leaderboard-model-v1-3.ts");
const read=(path:string)=>readFileSync(new URL("../"+path,import.meta.url),"utf8");

const zero={completedExpressSessions:0,totalKnown:0,longestStreak:0,level:1,bestGlobalRating:null,completedDuels:0,wonDuels:0,
 completedDailyChallenges:0,perfectDailyChallenges:0,dailyCorrectAnswers:0};
assert.equal(PROFILE_BADGE_DEFINITIONS_V1.length,10);
assert.equal(PROFILE_BADGE_DEFINITIONS_V14.length,30);
assert.equal(PROFILE_BADGE_CATEGORIES_V14.length,6);
assert.equal(new Set([...PROFILE_BADGE_DEFINITIONS_V1,...PROFILE_BADGE_DEFINITIONS_V14].map(b=>b.key)).size,40);
assert.equal(new Set(PROFILE_BADGE_DEFINITIONS_V14.map(b=>b.title)).size,30);
assert.deepEqual(buildProfileBadgesV14(zero).slice(0,10),buildProfileBadgesV1(zero),"Original badge states preserved");
assert.equal(buildProfileBadgesV14(zero).length,40);
assert.equal(buildProfileBadgesV14(zero).filter(b=>b.unlocked).length,0);
for(const def of PROFILE_BADGE_DEFINITIONS_V14){
 assert.ok(PROFILE_BADGE_CATEGORIES_V14.some(c=>c.key===def.category),"Category defined");
 assert.ok(def.target>=1 && Number.isInteger(def.target));
 assert.equal(buildProfileBadgesV14({...zero,[def.metric]:def.target-1}).find(b=>b.key===def.key)?.unlocked,false,def.key+" before");
 const earned=buildProfileBadgesV14({...zero,[def.metric]:def.target}).find(b=>b.key===def.key)!;
 assert.equal(earned.unlocked,true,def.key);
 assert.equal(earned.value,def.target);
 assert.equal(earned.progress,1);
 assert.equal(earned.asset,`/brand/badges/profile-v14/${def.key}.webp`);
 assert.equal(typeof earned.icon,"string");
 const more=buildProfileBadgesV14({...zero,[def.metric]:def.target+10000}).find(b=>b.key===def.key)!;
 assert.equal(more.unlocked,true);assert.equal(more.value,def.target);
}
assert.throws(()=>buildProfileBadgesV14({...zero,dailyCorrectAnswers:-2}),/Statistiques de badges invalides/);
assert.throws(()=>buildProfileBadgesV14({...zero,completedDuels:Number.NaN}),/Statistiques de badges invalides/);
assert.equal(buildProfileBadgesV14({...zero,completedDailyChallenges:1,perfectDailyChallenges:1,dailyCorrectAnswers:7})
 .find(b=>b.key==="perfect-daily-1")?.unlocked,true);
assert.equal(buildProfileBadgesV14({...zero,bestGlobalRating:500}).find(b=>b.key==="culture-score-500")?.unlocked,true);
assert.equal(PROFILE_BADGE_DEFINITIONS_V14.some(b=>b.metric==="bestGlobalRating"),false,"Do not mix official V4 and historical rating scales");

const legacy=buildProfileOverviewV1({
 username:"BadgePlayer",cultureScore:370,currentStreak:2,
 xp:{level:6,totalXp:1840,currentLevelXp:1500,nextLevelXp:2100,progress:340/600},
 totalKnown:37,leagueRank:3,friends:2,
 facts:{completedExpressSessions:8,bestGlobalRating:505,completedDuels:12,wonDuels:4,longestStreak:4},
});
const facts={completedExpressSessions:8,totalKnown:37,longestStreak:4,level:6,bestGlobalRating:505,completedDuels:12,wonDuels:4,
 completedDailyChallenges:9,perfectDailyChallenges:1,dailyCorrectAnswers:41};
const full={...legacy,badges:buildProfileBadgesV14(facts)};
const html=renderToStaticMarkup(React.createElement(ProfileOverviewV1,{profile:full}));
assert.equal((html.match(/data-badge-key=/g)??[]).length,40);
assert.match(html,/\d+ \/ 40 débloqués/);
assert.equal((html.match(/href="#badges-/g)??[]).length,6,"Accessible category navigation");
for(const category of PROFILE_BADGE_CATEGORIES_V14){
 assert.match(html,new RegExp('id="badges-'+category.key+'"'));
 assert.ok(html.includes(category.label.replaceAll("&","&amp;")));
}
assert.match(html,/profile-v14/);
assert.equal((html.match(/profile-v14%2F/g)??[]).length>=30 || (html.match(/profile-v14\//g)??[]).length>=30,true,"30 badge illustrations rendered");
assert.match(html,/Débloqué/);
assert.match(html,/Verrouillé/);
assert.match(html,/grayscale saturate-0 opacity-35/);
assert.equal((html.match(/role="progressbar"/g)??[]).length,full.badges.filter(b=>!b.unlocked).length+1);
assert.ok(html.includes("badge-perfect")===false,"No unsupported exclusive artwork URLs");
const profileSource=read("lib/profile/profile-v1.ts");
assert.match(profileSource,/get_profile_daily_badge_facts_v14/);
assert.match(profileSource,/p_actor_id:identity\.userId/);
assert.match(profileSource,/numberFact\(dailyRaw\.daily_correct_answers\)/);
const definitionCode=read("lib/profile/badges-v14.ts");
assert.doesNotMatch(definitionCode,/Math\.random|Date\.now|window|localStorage|createAdminClient|update\(/);

const date="2026-10-17";
const boardData={challengeDate:date,participants:4,
 top:[
  {rank:1,username:"PlayerAlpha",correctAnswers:7,elapsedSeconds:57,isSelf:false},
  {rank:2,username:"PlayerBravo",correctAnswers:7,elapsedSeconds:83,isSelf:true},
  {rank:2,username:"PlayerCharlie",correctAnswers:7,elapsedSeconds:83,isSelf:false},
  {rank:4,username:"PlayerDelta",correctAnswers:6,elapsedSeconds:42,isSelf:false},
 ],
 personal:{rank:2,username:"PlayerBravo",correctAnswers:7,elapsedSeconds:83,isSelf:true,inTopTen:true}};
const timed=projectYesterdayTimedLeaderboardV15(boardData,date);
assert.equal(timed.mode,"score-time");
assert.equal(timed.top.length,4);
assert.deepEqual(timed.top.map(r=>r.rank),[1,2,2,4]);
assert.deepEqual(timed.top.map(r=>r.elapsedSeconds),[57,83,83,42]);
assert.equal(timed.personal?.elapsedSeconds,83);
assert.equal(formatElapsedSecondsV15(57),"0:57");
assert.equal(formatElapsedSecondsV15(83),"1:23");
assert.equal(formatElapsedSecondsV15(3661),"1:01:01");
assert.equal(formatElapsedSecondsV15(null),"Non mesuré");
assert.throws(()=>projectYesterdayTimedLeaderboardV15({...boardData,top:[{...boardData.top[0],elapsedSeconds:0},...boardData.top.slice(1)]},date),/Invalid leaderboard elapsed/);
assert.throws(()=>projectYesterdayTimedLeaderboardV15({...boardData,top:[{...boardData.top[0],elapsedSeconds:"0:57"},...boardData.top.slice(1)]},date),/Invalid leaderboard elapsed/);
assert.throws(()=>projectYesterdayTimedLeaderboardV15(boardData,"2026-10-16"),/Invalid leaderboard/);
assert.equal("elapsedSeconds" in projectYesterdayLeaderboardV13(boardData,date).top[0],false,"Legacy projection stays private");
for(const entry of [
 {flag:"1",vercelEnv:"preview"},{flag:"1",vercelEnv:"production"}
])assert.equal(timedLeaderboardEnabledV15(entry),true);
for(const entry of [{flag:"0",vercelEnv:"preview"},{flag:"1",vercelEnv:"development"},{flag:undefined,vercelEnv:"preview"}])
 assert.equal(timedLeaderboardEnabledV15(entry),false);
const view=renderToStaticMarkup(React.createElement(YesterdayLeaderboardViewV13,{board:timed}));
assert.match(view,/Comment sont départagés les joueurs/);
assert.match(view,/Durée/);
assert.match(view,/1:23/);
assert.match(view,/Ex æquo/);
assert.match(view,/pauses/);
assert.match(view,/médailles/);
assert.doesNotMatch(view,/PlayerAlpha.*private.*answer/);
const legacyHtml=renderToStaticMarkup(React.createElement(YesterdayLeaderboardViewV13,{board:projectYesterdayLeaderboardV13(boardData,date)}));
assert.doesNotMatch(legacyHtml,/Comment sont départagés les joueurs|<th[^>]*>Durée<\/th>/);
assert.match(legacyHtml,/Même nombre de bonnes réponses, même rang/);
const sql=read("supabase/migrations/20261018130612_daily_challenge_timed_badges_v14.sql");
for(const part of [
 /create or replace function public\.get_daily_challenge_yesterday_leaderboard_v1_5/,
 /create or replace function public\.get_profile_daily_badge_facts_v14/,
 /rank\(\) over\(order by correct_answers desc,elapsed_seconds asc nulls last\)/,
 /row_number\(\) over\(order by correct_answers desc,elapsed_seconds asc nulls last,id\)/,
 /completed_at<\(\(v_date\+1\)::timestamp at time zone 'Europe\/Paris'\)/,
 /count\(\*\) filter\(where correct_answers=7\)/,
 /group by r\.id having count\(\*\)=7/,
 /security definer set search_path=''/,
 /from public,anon,authenticated,service_role/,
 /to service_role/,
 ])assert.match(sql,part);
assert.doesNotMatch(sql,/\bupdate\s+public\.|\bdelete\s+from\s+public\.|\balter\s+table\s+public\.|create table/i);
assert.doesNotMatch(sql,/create or replace function public\.get_daily_challenge_yesterday_leaderboard_v1_3/);
const loader=read("lib/daily-challenge/daily-challenge-leaderboard-v1-3.ts");
assert.match(loader,/V14_TIMED_DAILY_LEADERBOARD/);
assert.match(loader,/getYesterdayLeaderboardV13\(\)/);
assert.match(loader,/get_daily_challenge_yesterday_leaderboard_v1_5/);
console.log("PASS UX V1.4: 10 legacy + 30 new milestones, accessible categories, score/time ranking and private read-only RPC isolation");
