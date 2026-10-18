import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";

// The badge tests install Next/image and request-auth mocks before the imports.
await import("./test-profile-badges-v1.mts");
const {ProfileOverviewV1}=await import("../components/profile/profile-overview-v1.tsx");
const {buildProfileOverviewV1}=await import("../lib/profile/profile-presentation-v1.ts");
const {DeepAnalysisCardV1_6}=await import("../components/profile/deep-analysis-card-v1-6.tsx");
const {presentHomeRating}=await import("../lib/progression/home-presentation-v1.ts");
const progression=JSON.parse(readFileSync("docs/player-progression-v1.example.json","utf8"));
const profile=buildProfileOverviewV1({
 username:"UXV12Test",cultureScore:999,currentStreak:2,
 xp:{level:2,totalXp:180,currentLevelXp:100,nextLevelXp:300,progress:0.4},
 totalKnown:14,leagueRank:2,friends:3,
 dailyChallenge:{averageScore:823.5,sampleSize:7},
 facts:{completedExpressSessions:9,bestGlobalRating:510,completedDuels:4,wonDuels:2,longestStreak:5},
});
assert.equal(profile.secondaryStats.expressSessions,9);
assert.equal(profile.secondaryStats.dailyAverageScore,823.5);
assert.equal(profile.secondaryStats.dailyChallengeSample,7);
const initial=JSON.stringify({profile,progression});
const html=renderToStaticMarkup(React.createElement(ProfileOverviewV1,{
 profile,progression,analysis:React.createElement(DeepAnalysisCardV1_6,{status:"completed"}),
}));
assert.equal((html.match(/<h1\b/g)??[]).length,1);
assert.match(html,/Mon profil/);
assert.match(html,/UXV12Test/);
assert.match(html,/Mon niveau et mon score de culture/);
assert.match(html,/Score de culture/);
assert.match(html,/Niveau [0-9]/);
assert.match(html,/À propos des XP/);
assert.match(html,/À propos de ce score/);
assert.match(html,/Évolution récente/);
assert.match(html,/Progression dans les 7 domaines/);
assert.equal((html.match(/aria-label="Explorer le domaine /g)??[]).length,7);
assert.equal((html.match(/data-badge-key=/g)??[]).length,10);
assert.match(html,/Verrouillé/);
assert.match(html,/Débloqué/);
assert.match(html,/Sessions Express/);
assert.match(html,/Connaissances découvertes/);
assert.match(html,/Connaissances maîtrisées/);
assert.match(html,/Score moyen du défi/);
assert.match(html,/7 derniers défis/);
assert.match(html,/Duels terminés/);
assert.match(html,/Victoires en duel/);
assert.match(html,/href="\/jeu\/amis"/);
assert.match(html,/href="\/jeu\/duels"/);
assert.match(html,/href="\/jeu\/profil\/analyse\/resultat"/);
assert.doesNotMatch(html,/Voir ma ligue/);
assert.equal(JSON.stringify({profile,progression}),initial,"Unified Profile must not mutate scoring or badge facts");
const expectedScore=presentHomeRating(progression.knowledgeRating).value;
assert.ok(html.includes(expectedScore),"Displayed score uses the canonical V4/V0 progression, not independent profile copies");
const legacy=renderToStaticMarkup(React.createElement(ProfileOverviewV1,{profile}));
assert.match(legacy,/Progression XP/);
assert.equal((legacy.match(/data-badge-key=/g)??[]).length,10);
const noData=buildProfileOverviewV1({...{
 username:"New",cultureScore:null,currentStreak:0,
 xp:{level:1,totalXp:0,currentLevelXp:0,nextLevelXp:100,progress:0},
 totalKnown:0,leagueRank:null,friends:null,
 facts:{completedExpressSessions:0,bestGlobalRating:null,completedDuels:0,wonDuels:0,longestStreak:0},
}});
assert.equal(noData.secondaryStats.dailyAverageScore,null);
assert.equal(noData.secondaryStats.dailyChallengeSample,0);
assert.equal(renderToStaticMarkup(React.createElement(ProfileOverviewV1,{profile:noData})).includes("Aucun défi terminé récemment"),true);
const nav=readFileSync("components/product-navigation-v1.tsx","utf8");
assert.match(nav,/href: "\/jeu\/profil", label: "Profil"/);
assert.match(nav,/PRODUCT_NAVIGATION_ICONS_V1 = \["home", "brain", "explore", "profile"/);
const config=readFileSync("next.config.ts","utf8");
assert.match(config,/source: "\/jeu\/progression", destination: "\/jeu\/profil", permanent: false/);
const route=readFileSync("app/protected/profile/page.tsx","utf8");
assert.match(route,/getProfileDashboardV12\(\)/);
assert.match(route,/progression=\{progression\}/);
assert.match(route,/RewardCelebrationHostV1/);
assert.match(route,/user\?\.is_anonymous/);
assert.match(route,/DeepAnalysisCardV1_6/);
const service=readFileSync("lib/profile/profile-v1.ts","utf8");
assert.match(service,/getProfileDashboardV12 = cache/);
assert.match(service,/getDailyChallengeHistoryV1\(\)\.catch/);
assert.match(service,/return \{ profile, progression \};/);
assert.doesNotMatch(service,/\.update\(|\.insert\(|\.delete\(/);
console.log("PASS UX V1.2: one profile, 7 domains, preserved V4 and XP, ten badges, analysis, challenge mean and 4-nav migration");
