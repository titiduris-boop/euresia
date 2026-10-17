import {NextResponse} from "next/server";
import {requireAdminV1} from "@/lib/admin/admin-access-v1";
import {createAdminClient} from "@/lib/supabase/admin";
import {publicQuestionProofV4107} from "@/lib/learning/v4107-public-proof";

/** V4.11 shadow observation: admin's own verified new captures only. Never writes ratings or XP. */
export async function GET() {
 try {
  const actor=await requireAdminV1();
  if(actor.role!=="owner" && actor.role!=="admin") throw new Error("Access denied");
  const admin=createAdminClient();
  const {data:events,error}=await admin.from("v411_shadow_attempt_events")
    .select("attempt_id,presentation_id,user_id,observed_at")
    .eq("user_id",actor.id).order("observed_at").limit(501);
  if(error||!events||events.length>500) throw new Error("Evidence unavailable");
  if(events.length===0) return NextResponse.json({mode:"shadow_only",proofCount:0,
    note:"No attested V4.11 events; official score remains V0.1."},
    {headers:{"Cache-Control":"private, no-store"}});
  const [{data:attempts,error:attemptError},{data:presentations,error:presentationError}]=await Promise.all([
   admin.from("attempts")
    .select("id,user_id,mission_run_id,mission_step_id,interaction_id,content_release_id,v411_presentation_id,is_correct")
    .eq("user_id",actor.id).in("id",events.map(e=>e.attempt_id)),
   admin.from("v411_mission_presentations")
    .select("id,user_id,mission_run_id,mission_step_id,interaction_id,release_id,public_question,public_content_digest,proof_version")
    .eq("user_id",actor.id).in("id",events.map(e=>e.presentation_id)),
  ]);
  if(attemptError||presentationError||!attempts||!presentations||
     attempts.length!==events.length||presentations.length!==events.length)
    throw new Error("Missing evidence");
  const attemptMap=new Map(attempts.map(a=>[a.id,a]));
  const presentationMap=new Map(presentations.map(p=>[p.id,p]));
  let correct=0;
  for(const event of events){
   const a=attemptMap.get(event.attempt_id),p=presentationMap.get(event.presentation_id);
   if(!a||!p||a.user_id!==actor.id||p.user_id!==actor.id||
      a.v411_presentation_id!==p.id||a.mission_run_id!==p.mission_run_id||
      a.mission_step_id!==p.mission_step_id||a.interaction_id!==p.interaction_id||
      a.content_release_id!==p.release_id||p.proof_version!=="v4107-utf8-length-v1")
     throw new Error("Inconsistent attempt/presentation");
   const proof=publicQuestionProofV4107({missionRunId:p.mission_run_id,
     missionStepId:p.mission_step_id,releaseId:p.release_id,question:p.public_question});
   if(proof.publicContentDigest!==p.public_content_digest)
     throw new Error("Invalid question digest");
   if(a.is_correct) correct++;
  }
  return NextResponse.json({mode:"shadow_only",proofCount:events.length,
    correctCount:correct,incorrectCount:events.length-correct,
    note:"Only attested new server-issued questions; no calibrated V4 scores or historical replay; official V0.1 is unchanged."},
    {headers:{"Cache-Control":"private, no-store"}});
 } catch {
  return NextResponse.json({error:"Shadow observation unavailable"},
    {status:404,headers:{"Cache-Control":"private, no-store"}});
 }
}
