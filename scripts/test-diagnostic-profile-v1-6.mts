import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import './player-progression-test-runtime.mts';
const {DeepAnalysisCardV1_6}=await import('../components/profile/deep-analysis-card-v1-6.tsx');
const {ProfileOverviewV1}=await import('../components/profile/profile-overview-v1.tsx');
const {buildProfileOverviewV1}=await import('../lib/profile/profile-presentation-v1.ts');
const profile=buildProfileOverviewV1({username:'ExplorateurTest',cultureScore:520,currentStreak:2,xp:{level:6,totalXp:1840,currentLevelXp:1500,nextLevelXp:2100,progress:340/600},totalKnown:37,leagueRank:4,friends:3,facts:{completedExpressSessions:8,bestGlobalRating:417,completedDuels:12,wonDuels:2,longestStreak:4}});
const original=structuredClone(profile);
for(const [status,label,cta,path] of [
 ['not_started','À réaliser','Lancer','/protected/profile/analysis'],
 ['in_progress','En cours','Reprendre','/protected/profile/analysis'],
 ['completed','Terminée','Voir les résultats','/protected/profile/analysis/result'],
 ['unavailable','Indisponible',null,null],
] as const){
 const card=React.createElement(DeepAnalysisCardV1_6,{status});
 const html=renderToStaticMarkup(card);assert.ok(html.includes(label));assert.match(html,/30 nouvelles questions/);assert.match(html,/aria-labelledby="deep-analysis-title"/);
 if(cta){assert.ok(html.includes(cta));assert.ok(html.includes(`href="${path}"`));assert.match(html,/min-h-11/);}else assert.doesNotMatch(html,/href=/);
 const combined=renderToStaticMarkup(React.createElement(ProfileOverviewV1,{profile,analysis:card}));
 assert.match(combined,/ExplorateurTest/);assert.match(combined,/520/);assert.match(combined,/1 840|1 840/);assert.equal((combined.match(/data-badge-key=/g)??[]).length,10);
 assert.doesNotMatch(combined,/accepted_answers|solution_payload|display_name|@example|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/i);
 assert.deepEqual(profile,original,'Adding analysis does not mutate statistics or badges');
}
console.log('PASS V1.6 profile UI: four states, public labels, accessible CTAs, unchanged XP/streak/rating/ten badges and no private identifiers');
