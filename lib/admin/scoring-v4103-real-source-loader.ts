import "server-only";
import {requireAdminV1} from "@/lib/admin/admin-access-v1";
import {createAdminClient} from "@/lib/supabase/admin";
import {inspectRealMissionEvidenceV4103, type RealRunV4103, type RealStepV4103,
  type RealAttemptV4103, type RealQuestionVersionV4103} from "@/lib/admin/scoring-v4103-real-source";

/**
 * V4.10.3: reads bounded metadata from real completed missions.
 * A player ID is required for server-side ownership checks but NEVER returned.
 * No private response bodies, solutions, emails, XP or player ratings are fetched.
 * No changes to any game or Supabase table.
 */
const MAX_MISSIONS=25;
const MAX_ROWS=500;

type DbRun={id:string;user_id:string;mission_id:string;content_release_id:string};
type DbStep={id:string;mission_id:string;interaction_id:string|null;position:number};
type DbAttempt={
  id:string;user_id:string;mission_run_id:string;mission_step_id:string|null;
  interaction_id:string;knowledge_node_id:string;interaction_type:string;
  interaction_difficulty:number;content_release_id:string|null;presentation_id:string|null;
};
type DbVersion={
  release_id:string;interaction_id:string;knowledge_node_id:string;
  interaction_type:string;base_difficulty:number;public_payload:unknown;
};

function checked<T>(value: {data:T[]|null;error:{message:string}|null}, label:string):T[] {
  if (value.error || !value.data || value.data.length >= MAX_ROWS) {
    // A query truncated by a server limit must not imply complete evidence.
    throw new Error("Audit V4.10.3 incomplet : lecture "+label+" impossible ou tronquée.");
  }
  return value.data;
}

export async function loadRealMissionEvidenceV4103() {
  await requireAdminV1();
  const admin = createAdminClient();
  const runsResult=await admin.from("mission_runs")
    .select("id,user_id,mission_id,content_release_id")
    .eq("status","completed")
    .order("completed_at",{ascending:false})
    .order("id",{ascending:false})
    .limit(MAX_MISSIONS);
  if (runsResult.error || !runsResult.data) {
    throw new Error("Audit V4.10.3 : lecture des missions impossible.");
  }
  const runs:RealRunV4103[]=(runsResult.data as DbRun[]).map(run=>({
    id:run.id,userId:run.user_id,missionId:run.mission_id,contentReleaseId:run.content_release_id,
  }));
  if (!runs.length) return inspectRealMissionEvidenceV4103([],[],[],[]);
  const missionIds=[...new Set(runs.map(run=>run.missionId))];
  const runIds=runs.map(run=>run.id);
  const [attemptsResult,stepsResult]=await Promise.all([
    admin.from("attempts")
      .select("id,user_id,mission_run_id,mission_step_id,interaction_id,knowledge_node_id,interaction_type,interaction_difficulty,content_release_id,presentation_id")
      .in("mission_run_id",runIds).order("id",{ascending:true}).limit(MAX_ROWS),
    admin.from("mission_steps")
      .select("id,mission_id,interaction_id,position")
      .in("mission_id",missionIds).order("position",{ascending:true}).limit(MAX_ROWS),
  ]);
  const dbAttempts=checked(attemptsResult,"des réponses") as DbAttempt[];
  const dbSteps=checked(stepsResult,"des étapes") as DbStep[];
  const attempts:RealAttemptV4103[]=dbAttempts.map(a=>({
    id:a.id,userId:a.user_id,missionRunId:a.mission_run_id,missionStepId:a.mission_step_id,
    interactionId:a.interaction_id,knowledgeNodeId:a.knowledge_node_id,interactionType:a.interaction_type,
    interactionDifficulty:Number(a.interaction_difficulty),contentReleaseId:a.content_release_id,
    presentationId:a.presentation_id,
  }));
  const steps:RealStepV4103[]=dbSteps.map(s=>({
    id:s.id,missionId:s.mission_id,interactionId:s.interaction_id,position:Number(s.position),
  }));
  const interactionIds=[...new Set(attempts.map(a=>a.interactionId))].filter(Boolean);
  const releases=[...new Set(attempts.map(a=>a.contentReleaseId))].filter((v):v is string=>typeof v==="string"&&v.length>0);
  let versions:RealQuestionVersionV4103[]=[];
  if (releases.length && interactionIds.length) {
    const versionsResult=await admin.from("interaction_versions_v2")
      .select("release_id,interaction_id,knowledge_node_id,interaction_type,base_difficulty,public_payload")
      .in("release_id",releases).in("interaction_id",interactionIds)
      .order("interaction_id",{ascending:true}).limit(MAX_ROWS);
    const dbVersions=checked(versionsResult,"des versions de questions") as DbVersion[];
    versions=dbVersions.map(v=>({
      releaseId:v.release_id,interactionId:v.interaction_id,knowledgeNodeId:v.knowledge_node_id,
      interactionType:v.interaction_type,baseDifficulty:Number(v.base_difficulty),
      publicPayload:v.public_payload,
    }));
  }
  // Only numeric statistics and flags. No player or attempt ID crosses into JSX.
  return inspectRealMissionEvidenceV4103(runs,attempts,steps,versions);
}
