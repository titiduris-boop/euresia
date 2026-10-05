// Read-only historical compatibility audit. This script exposes no write operation.
import { createClient } from "@supabase/supabase-js";
import { registerHooks } from "node:module";
import type { ResumeRunV1, ResumeAttemptV1, ResumeStepV1 } from "../lib/learning/mission-run-resume-v1.ts";
registerHooks({resolve(specifier,context,next) {
  if(specifier === "@/lib/learning/mission-journey-v1") return {url:new URL("../lib/learning/mission-journey-v1.ts",import.meta.url).href,shortCircuit:true};
  return next(specifier,context);
}});
const { canonicalMissionRunV1, resumeRunColumnsV1, resumeAttemptColumnsV1 } = await import("../lib/learning/mission-run-resume-v1.ts");
try { process.loadEnvFile(".env.local"); } catch { /* supplied environment */ }
if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) throw new Error("Missing Supabase environment");
const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
async function read(table: string, columns: string) {
  const rows = [];
  for (let offset=0; ;offset+=1000) {
    const {data,error} = await client.from(table).select(columns).order("id").range(offset,offset+999);
    if (error || !data) throw new Error(`${table}: ${error?.message ?? "Missing data"}`);
    rows.push(...data); if(data.length<1000) return rows;
  }
}
const [runs,steps,attempts] = await Promise.all([
  read("mission_runs",resumeRunColumnsV1) as Promise<ResumeRunV1[]>,
  read("mission_steps","id,mission_id,position,role,interaction_id") as Promise<(ResumeStepV1 & {mission_id:string})[]>,
  read("attempts",resumeAttemptColumnsV1) as Promise<ResumeAttemptV1[]>,
]);
const groups = new Map<string,ResumeRunV1[]>();
for(const run of runs.filter(run=>run.status==="in_progress")) {
  const key=JSON.stringify([run.user_id,run.mission_id,run.learning_session_id,run.session_slot_id]);
  groups.set(key,[...(groups.get(key)??[]),run]);
}
const duplicates=[...groups.values()].filter(group=>group.length>1);
console.log(JSON.stringify({auditedAt:new Date().toISOString(),mode:"SELECT ONLY",scope:"active runs grouped by owner, Mission, session and slot",duplicateGroups:duplicates.length,duplicateRuns:duplicates.reduce((n,g)=>n+g.length,0),groups:duplicates.map((group,i)=>{
  const ordered=[...group].sort((a,b)=>a.started_at.localeCompare(b.started_at)||a.id.localeCompare(b.id));
  const label=(id:string)=>`run-${ordered.findIndex(r=>r.id===id)+1}`;
  const result=canonicalMissionRunV1(group,steps.filter(s=>s.mission_id===group[0].mission_id),attempts,group[0].user_id,group[0].mission_id);
  const previous=[...group].sort((a,b)=>b.started_at.localeCompare(a.started_at))[0];
  return {group:i+1,context:group[0].learning_session_id?"Express":"standalone",runCount:group.length,runs:result.ranked.map(r=>({run:label(r.run.id),startedAt:r.run.started_at,contiguousScoredSteps:r.progress})),beforeSelected:label(previous.id),afterSelected:label(result.selected!.run.id),reason:result.ranked[0].progress>result.ranked[1].progress?"most advanced contiguous scored progression":"equal progression; newest started_at then id"};
})},null,2));
