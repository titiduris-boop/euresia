import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import "./player-progression-test-runtime.mts";

const {deepRetakeAvailabilityV17,weeklyDeepAnalysisEnabledV17,DEEP_ANALYSIS_RETAKE_WAIT_MS_V17} =
  await import("../lib/learning/deep-analysis-retake-v17.ts");
const {DeepAnalysisCardV1_6}=await import("../components/profile/deep-analysis-card-v1-6.tsx");
const {KnowledgeOverview}=await import("../components/knowledge/knowledge-overview.tsx");
const {buildPlayerKnowledgeV1}=await import("../lib/progression/player-knowledge-model-v1.ts");
const read=(path:string)=>readFileSync(new URL("../"+path,import.meta.url),"utf8");

const start="2026-10-10T15:00:00.000Z";
const boundary="2026-10-17T15:00:00.000Z";
assert.equal(DEEP_ANALYSIS_RETAKE_WAIT_MS_V17,604800000);
assert.deepEqual(deepRetakeAvailabilityV17(null,new Date(start)),{status:"available",nextEligibleAt:null});
assert.deepEqual(deepRetakeAvailabilityV17(start,new Date("2026-10-17T14:59:59.999Z")),
 {status:"cooldown",nextEligibleAt:boundary});
assert.deepEqual(deepRetakeAvailabilityV17(start,new Date(boundary)),{status:"available",nextEligibleAt:null});
assert.deepEqual(deepRetakeAvailabilityV17(start,new Date("2026-10-20T00:00:00Z")),{status:"available",nextEligibleAt:null});
assert.throws(()=>deepRetakeAvailabilityV17("not-a-date",new Date()),/Invalid diagnostic/);
assert.equal(weeklyDeepAnalysisEnabledV17({flag:"1",vercelEnv:"preview"}),true);
assert.equal(weeklyDeepAnalysisEnabledV17({flag:"1",vercelEnv:"production"}),true);
for(const env of [
 {flag:"0",vercelEnv:"production"},
 {flag:undefined,vercelEnv:"production"},
 {flag:"1",vercelEnv:"development"},
 {flag:"1",vercelEnv:undefined},
]) assert.equal(weeklyDeepAnalysisEnabledV17(env),false);

for(const [status,label,action] of [
 ["not_started","À réaliser","Lancer"],["in_progress","En cours","Reprendre"],
 ["completed","Terminée","Voir mon dernier résultat"],["available","Disponible","Refaire mon analyse"],
 ["cooldown","En attente","Voir mon dernier résultat"],["unavailable","Indisponible",null],
] as const){
 const html=renderToStaticMarkup(React.createElement(DeepAnalysisCardV1_6,{status,
  nextEligibleAt:status==="cooldown"?boundary:null}));
 assert.match(html,/30 nouvelles questions/);
 assert.ok(html.includes(label),status);
 assert.ok(html.includes("score V4 officiel"),"Analysis must not imply it directly increases Candidate 4");
 if(action)assert.ok(html.includes(action),status);
 if(status==="cooldown"){
  assert.match(html,/sept jours/);
  assert.match(html,/17 oct/);
  assert.doesNotMatch(html,/Refaire mon analyse|href="\/jeu\/profil\/analyse"/);
  assert.match(html,/href="\/jeu\/profil\/analyse\/resultat"/);
 }
 if(status==="available"){
  assert.match(html,/href="\/jeu\/profil\/analyse"/);
  assert.match(html,/href="\/jeu\/profil\/analyse\/resultat"/);
 }
 if(status==="unavailable")assert.doesNotMatch(html,/href=/);
}

const migration=read("supabase/migrations/20261018144500_weekly_deep_analysis_v1_7.sql");
assert.match(migration,/drop index if exists public\.diagnostic_runs_stage_v1_6_unique/);
assert.match(migration,/create unique index if not exists diagnostic_runs_initial_stage_unique_v1_7/);
assert.match(migration,/where analysis_kind='initial'/);
assert.match(migration,/ensure_deep_retake_v1_7/);
assert.match(migration,/security definer set search_path=''/i);
assert.match(migration,/pg_advisory_xact_lock/);
assert.match(migration,/where user_id=p_actor_id and status='in_progress'/);
assert.match(migration,/max\(completed_at\)/);
assert.match(migration,/interval '7 days'/);
assert.match(migration,/p_expected_release/);
assert.match(migration,/Selection release changed/);
assert.match(migration,/WEEKLY_DEEP_COOLDOWN/);
assert.match(migration,/revoke all on function public\.ensure_deep_retake_v1_7\(uuid,text\)/);
assert.match(migration,/to service_role/);
assert.doesNotMatch(migration,/delete\s+from\s+public\.|truncate\s+public\.|update\s+public\.(?:attempts|user_global_ratings|user_knowledge_states)/i);
const ensure=read("app/api/diagnostic/start/route.ts");
assert.match(ensure,/retake = kind === "deep"/);
assert.match(ensure,/weeklyDeepAnalysisEnabledV17/);
assert.match(ensure,/retake && !expectedRelease/);
assert.match(ensure,/ensure_deep_retake_v1_7/);
assert.match(ensure,/status:429/);
const loader=read("lib/learning/diagnostic-two-stage-v1-6.ts");
assert.match(loader,/status","in_progress"\)\.maybeSingle/);
assert.match(loader,/status","completed"\)/);
assert.match(loader,/\.order\("completed_at",\{ascending:false\}\)\.limit\(1\)/);
assert.match(loader,/deepRetakeAvailabilityV17/);
assert.match(loader,/loadUserDiagnosticReservationsV1_6/);
assert.match(loader,/planDistinctDiagnosticQuestionsV1_6/);
assert.match(loader,/getAnalysisResultV1_6/);
const page=read("app/protected/profile/analysis/page.tsx");
assert.match(page,/state\.status === 'completed' \|\| state\.status === 'cooldown'/);
const results=read("components/diagnostic-result-v1-6.tsx");
assert.match(results,/distinct du score officiel V4/);
const know=read("components/knowledge/knowledge-overview.tsx");
for(const phrase of ["Comment progresser et quand réviser","inférieure à 55","75 %","65 %","trois révisions","1, 3, 7, 14, 30 puis 60","score de culture V4"]){
 assert.ok(know.includes(phrase),phrase);
}
console.log("PASS UX V1.3: exact 7-day cooldown, private atomic retake, no historical rewrites, legacy controls, revision pedagogy and separate V4 score");
