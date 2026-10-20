import "server-only";

import {createAdminClient} from "@/lib/supabase/admin";
import {calculateVerifiedShadowV412,assertCompleteShadowRunCoverageV412} from "./v412-shadow-projection";
import {readExactByIdV413,readManyByKeysV413,V413_MAX_SHADOW_EVENTS} from "./v413-bounded-shadow-read";

/**
 * V4.15 official CURRENT rating derives exclusively from server-issued
 * immutable future mission evidence. There is NO historic V0->V4 backfill.
 * Failure never falls back to a V0 score mislabeled as V4.
 * No XP, legacy rating or leaderboard write is performed.
 */
export async function readVerifiedV415(userId:string){
 const admin=createAdminClient();
 const unique=(keys:string[])=>[...new Set(keys)];
 const {data:events,error:eventsError}=await admin.from("v411_shadow_attempt_events")
  .select("attempt_id,presentation_id,user_id,event_digest,observed_at")
  .eq("user_id",userId).order("observed_at").order("attempt_id")
  .limit(V413_MAX_SHADOW_EVENTS+1);
 if(eventsError||!events||events.length>V413_MAX_SHADOW_EVENTS)
  throw new Error("V4.15 unbounded evidence replay");
 if(events.length===0)return null;

 const [attempts,presentations]=await Promise.all([
  readExactByIdV413(events.map(e=>e.attempt_id),async ids=>
   await admin.from("attempts")
    .select("id,user_id,mission_run_id,mission_step_id,interaction_id,knowledge_node_id,content_release_id,v411_presentation_id,interaction_type,interaction_difficulty,is_correct,hint_used,attempt_number,created_at")
    .eq("user_id",userId).in("id",ids)),
  readExactByIdV413(events.map(e=>e.presentation_id),async ids=>
   await admin.from("v411_mission_presentations")
    .select("id,user_id,mission_run_id,mission_step_id,interaction_id,release_id,public_question,public_content_digest,proof_version,issued_at")
    .eq("user_id",userId).in("id",ids)),
 ]);
 const issuedRunIds=unique(presentations.map(p=>p.mission_run_id));
 // These are independent read-only evidence sets. Run together, while the
 // bounded paginator limits PostgREST concurrency within each large cohort.
 const nodeIds=unique(attempts.map(a=>a.knowledge_node_id));
 const stepIds=unique(presentations.map(p=>p.mission_step_id));
 const releaseIds=unique(presentations.map(p=>p.release_id));
 const [allRunAnswers,nodes,steps,versions]=await Promise.all([
  readManyByKeysV413(issuedRunIds,async ids=>
   await admin.from("attempts").select("id,mission_run_id,mission_step_id,v411_presentation_id")
    .eq("user_id",userId).in("mission_run_id",ids)),
  readExactByIdV413(nodeIds,async ids=>
   await admin.from("knowledge_nodes").select("id,chapter_id,importance").in("id",ids)),
  readExactByIdV413(stepIds,async ids=>
   await admin.from("mission_steps").select("id,role").in("id",ids)),
  (async()=>{
    const result:Array<{release_id:string;interaction_id:string;knowledge_node_id:string}>=[];
    for(const releaseId of releaseIds){
      const ids=unique(presentations.filter(p=>p.release_id===releaseId).map(p=>p.interaction_id));
      result.push(...await readManyByKeysV413(ids,async batch=>
        await admin.from("interaction_versions_v2").select("release_id,interaction_id,knowledge_node_id")
          .eq("release_id",releaseId).in("interaction_id",batch)));
    }
    return result;
  })(),
 ]);
 assertCompleteShadowRunCoverageV412(events.map(e=>e.attempt_id),issuedRunIds,allRunAnswers);

 const chapters=await readExactByIdV413(unique(nodes.map(n=>n.chapter_id)),async ids=>
  await admin.from("chapters").select("id,theme_id").in("id",ids));
 const themes=await readExactByIdV413(unique(chapters.map(c=>c.theme_id)),async ids=>
  await admin.from("themes").select("id,domain_id").in("id",ids));
 return calculateVerifiedShadowV412({
  actorId:userId,events,attempts,presentations,nodes,chapters,themes,steps,versions,
 });
}
export type VerifiedV415=NonNullable<Awaited<ReturnType<typeof readVerifiedV415>>>;
