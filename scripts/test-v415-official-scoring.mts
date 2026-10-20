import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {v415OfficialScoringEnabled} from "../lib/learning/v415-official-scoring-policy.ts";
import {presentOfficialV415} from "../lib/learning/v415-official-presentation.ts";
import type {PlayerProgressionV1} from "../lib/progression/player-progression-model-v1.ts";
import type {VerifiedV415} from "../lib/learning/v415-official-rating-loader.ts";

const switches=[
  {vercelEnv:"production",setting:"1",expected:true},
  {vercelEnv:"preview",setting:"1",expected:true},
  {vercelEnv:"development",setting:"1",expected:false},
  {vercelEnv:"production",setting:"0",expected:false},
  {vercelEnv:"production",setting:undefined,expected:false},
  {vercelEnv:undefined,setting:"1",expected:false},
];
for(const q of switches){
 assert.equal(v415OfficialScoringEnabled(q),q.expected);
}
const legacy={
 modelVersion:"v1",
 asOf:"2026-10-17T22:05:00Z",
 knowledgeRating:{
  rating:304.4,estimateStatus:"established",evidenceCount:80,
  productStatus:"Niveau établi",isEstablished:true,
  history:{snapshots:[{id:"v0-1",date:"2026-10-16T00:00:00Z",rating:304.4,sourceType:"mission",estimateStatus:"established",modelVersion:"v0.1"}],hasMore:false,initialDiagnostic:null},
  evolution:{currentRating:304.4,previousRating:300,deltaFromPrevious:4.4,deltaFromInitialDiagnostic:2},
 },
 domains:Array.from({length:7},(_,i)=>({
  domainId:"d"+i,slug:"domain-"+i,name:"Domaine "+i,sortOrder:i,
  rating:250+i,estimateStatus:"established",evidenceCount:70,
  productStatus:"Niveau établi",isEstablished:true,
  history:{snapshots:[{id:"v0-d"+i,date:"2026-10-16T00:00:00Z",rating:250+i,sourceType:"mission",estimateStatus:"established",modelVersion:"v0.1"}],hasMore:false,initialDiagnostic:null},
  evolution:{currentRating:250+i,previousRating:null,deltaFromPrevious:null,deltaFromInitialDiagnostic:null},
  knowledge:{totalSeen:4,learningCount:1,fragileCount:1,masteredCount:2,reviewDueCount:0},
 })),
 xp:{totalXp:1337,playerProgress:{level:12}},
 streak:{currentStreak:7,longestStreak:10,lastActiveDate:"2026-10-17"},
 knowledge:{totalKnown:18,totalSeen:18,unseenCount:null,learningCount:2,fragileCount:1,masteredCount:15,reviewDueCount:0},
} as unknown as PlayerProgressionV1;
const snap=JSON.stringify(legacy);
const empty=presentOfficialV415(legacy,null);
assert.equal(empty.knowledgeRating.rating,null,"No evidence cannot use V0");
assert.match(empty.knowledgeRating.productStatus,/nouvelle mission/);
assert.equal(empty.domains.filter(d=>d.rating!==null).length,0);
assert.equal(empty.knowledgeRating.history.snapshots.length,0,"Don't plot V0 history as V4");
assert.equal(empty.xp,legacy.xp);
assert.equal(empty.streak,legacy.streak);

const candidates=Array.from({length:5},(_,i)=>({
 domainId:"d"+i,masteryScore:[486,504.8,504.4,481.1,502.9][i],
 reliability:0.181,distinctKnowledge:1,scoredAnswers:3,status:"provisional" as const,
}));
const v4={
 kind:"experimental-candidate4-stability",
 paramsVersion:"v4-c4-guarded-2026-10-16+v4-c4-stability-experiment-2026-10-16",
 eventsValidated:18,eventsScored:18,eventsIgnored:0,correctAnswers:15,
 global:{masteryScore:495.9,reliability:0.211,breadth:5/7,domainCount:5,status:"partial"},
 domains:candidates,
 officialScoringChanged:false,
 evidenceScope:"Server issued proof",
} as unknown as VerifiedV415;
const p=presentOfficialV415(legacy,v4);
assert.equal(p.knowledgeRating.rating,495.9);
assert.match(p.knowledgeRating.productStatus,/partiel \(5\/7 domaines\)/);
assert.equal(p.knowledgeRating.history.snapshots.length,0);
assert.equal(p.knowledgeRating.evolution.deltaFromPrevious,null);
assert.deepEqual(p.domains.map(d=>d.rating),[486,504.8,504.4,481.1,502.9,null,null]);
assert.equal(p.domains[0].estimateStatus,"initial_estimate");
assert.equal(p.xp.totalXp,legacy.xp.totalXp);
assert.deepEqual(p.streak,legacy.streak);
assert.deepEqual(p.knowledge,legacy.knowledge);
const outage=presentOfficialV415(legacy,v4,"unavailable");
assert.equal(outage.knowledgeRating.rating,null);
assert.match(outage.knowledgeRating.productStatus,/indisponible/);
assert.equal(outage.domains.every(d=>d.rating===null),true);
assert.equal(JSON.stringify(legacy),snap,"Official overlay cannot mutate legacy progression");

const read=(p:string)=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const progress=read("lib/progression/player-progression-v1.ts");
const capture=read("app/api/mission-runs/questions/route.ts");
const answers=read("app/api/attempts/route.ts");
const loader=read("lib/learning/v415-official-rating-loader.ts");
assert.match(progress,/v415IsOfficialScoring\(\)/);
assert.match(progress,/if \(!verifiedV4\) return legacy/);
assert.match(progress,/presentOfficialV415\(legacy, result.value\)/);
assert.match(progress,/presentOfficialV415\(legacy, null, "unavailable"\)/);
assert.match(capture,/v415CanCapture\(admin,user\.id\)/);
assert.match(answers,/v411_presentation_id:verifiedV411PresentationId/);
assert.match(loader,/calculateVerifiedShadowV412/);
assert.match(loader,/assertCompleteShadowRunCoverageV412/);
assert.doesNotMatch(loader,/\.upsert\(|\.insert\(|\.delete\(|\.update\(/);
console.log("PASS V4.15 official projection: six release switches, legacy isolation, no fabricated scores, V4-only history, five-domain fallback and fail-closed proofs");
