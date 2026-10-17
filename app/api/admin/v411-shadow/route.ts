import {NextResponse} from "next/server";
import {getAdminActorV1} from "@/lib/admin/admin-access-v1";
import {createAdminClient} from "@/lib/supabase/admin";
import {calculateVerifiedShadowV412,assertCompleteShadowRunCoverageV412} from "@/lib/learning/v412-shadow-projection";

/**
 * Admin-only shadow of freshly attested answers for the caller's OWN account.
 * No replay of historical answers, no player reward or official KR mutation.
 */
export async function GET(){
 const actor=await getAdminActorV1();
 if(!actor||(actor.role!=="owner"&&actor.role!=="admin"))
  return NextResponse.json({error:"Not found"},{status:404,headers:{"Cache-Control":"private, no-store"}});
 if(process.env.V411_CAPTURE_ENABLED!=="1")
  return NextResponse.json({mode:"disabled",officialScoringChanged:false},
    {headers:{"Cache-Control":"private, no-store"}});
 try{
  const admin=createAdminClient();
  const {data:events,error:eventsError}=await admin.from("v411_shadow_attempt_events")
    .select("attempt_id,presentation_id,user_id,event_digest,observed_at")
    .eq("user_id",actor.id).order("observed_at").limit(151);
  if(eventsError||!events||events.length>150)throw new Error("Unbounded shadow cohort");
  if(events.length===0)
   return NextResponse.json({mode:"shadow",eventsValidated:0,officialScoringChanged:false,
     note:"No new V4.11 evidence; previous V0.1 attempts cannot be retroactively reconstructed."},
     {headers:{"Cache-Control":"private, no-store"}});
  const [{data:attempts,error:attemptError},{data:presentations,error:presentationError}]=await Promise.all([
   admin.from("attempts")
    .select("id,user_id,mission_run_id,mission_step_id,interaction_id,knowledge_node_id,content_release_id,v411_presentation_id,interaction_type,interaction_difficulty,is_correct,hint_used,attempt_number,created_at")
    .eq("user_id",actor.id).in("id",events.map(e=>e.attempt_id)),
   admin.from("v411_mission_presentations")
    .select("id,user_id,mission_run_id,mission_step_id,interaction_id,release_id,public_question,public_content_digest,proof_version,issued_at")
    .eq("user_id",actor.id).in("id",events.map(e=>e.presentation_id)),
  ]);
  if(attemptError||presentationError||!attempts||!presentations)throw new Error("Missing evidence");
  const unique=(values:string[])=>[...new Set(values)];
  const issuedRunIds=unique(presentations.map(p=>p.mission_run_id));
  // A preview-issued run may later be resumed by a legacy V0 production client.
  // Its canonical response is valid V0 but has no V4 receipt. Never present a
  // partial C4 replay as a complete experimental score.
  const {data:allRunAnswers,error:runAnswersError}=await admin.from("attempts")
    .select("id,mission_run_id,mission_step_id,v411_presentation_id")
    .eq("user_id",actor.id).in("mission_run_id",issuedRunIds).limit(501);
  if(runAnswersError||!allRunAnswers)throw new Error("Run coverage unavailable");
  assertCompleteShadowRunCoverageV412(events.map(e=>e.attempt_id),issuedRunIds,allRunAnswers);
  const nodeIds=unique(attempts.map(a=>a.knowledge_node_id));
  const stepIds=unique(presentations.map(p=>p.mission_step_id));
  const interactionIds=unique(presentations.map(p=>p.interaction_id));
  const releaseIds=unique(presentations.map(p=>p.release_id));
  const [nodesResult,stepsResult,versionsResult,legacyResult]=await Promise.all([
   admin.from("knowledge_nodes").select("id,chapter_id,importance").in("id",nodeIds),
   admin.from("mission_steps").select("id,role").in("id",stepIds),
   admin.from("interaction_versions_v2").select("release_id,interaction_id,knowledge_node_id")
    .in("release_id",releaseIds).in("interaction_id",interactionIds),
   admin.from("user_global_ratings").select("rating,model_version")
    .eq("user_id",actor.id).maybeSingle(),
  ]);
  if(nodesResult.error||stepsResult.error||versionsResult.error||legacyResult.error||
     !nodesResult.data||!stepsResult.data||!versionsResult.data)
    throw new Error("Invalid provenance");
  const {data:chapters,error:chapterError}=await admin.from("chapters")
    .select("id,theme_id").in("id",unique(nodesResult.data.map(n=>n.chapter_id)));
  if(chapterError||!chapters)throw new Error("Invalid chapters");
  const {data:themes,error:themeError}=await admin.from("themes")
    .select("id,domain_id").in("id",unique(chapters.map(c=>c.theme_id)));
  if(themeError||!themes)throw new Error("Invalid domains");
  const result=calculateVerifiedShadowV412({
   actorId:actor.id,
   events,attempts,presentations,nodes:nodesResult.data,chapters,themes,
   steps:stepsResult.data,versions:versionsResult.data,
  });
  const {data:catalogue,error:catalogueError}=await admin.from("domains")
    .select("id,name").in("id",result.domains.map(domain=>domain.domainId));
  if(catalogueError||!catalogue)throw new Error("Domain labels unavailable");
  const labels=new Map(catalogue.map(domain=>[domain.id,domain.name]));
  return NextResponse.json({
    mode:"shadow",
    ...result,
    domains:result.domains.map(domain=>({...domain,displayName:labels.get(domain.domainId)??"Domaine"})),
    officialV0:legacyResult.data?.model_version==="v0.1"
       ? {rating:Number(legacyResult.data.rating),modelVersion:"v0.1"}
       : null,
    note:"V4 Candidate 4 remains an uncalibrated experiment. Its score cannot be directly interpreted as a V0.1 rating. No official progression, XP, levels or badges are modified.",
  },{headers:{"Cache-Control":"private, no-store"}});
 }catch(error){
  const reason=error instanceof Error?error.message:"Unknown";
  console.error("V4.12 shadow evidence verification failed",reason);
  if(reason.startsWith("V4.12 incomplete evidence:")) {
   return NextResponse.json({
    mode:"shadow",blocked:"UNATTESTED_LEGACY_ANSWER",
    officialScoringChanged:false,
    note:"Une mission du pilote contient au moins une réponse sans reçu V4. V0.1 reste valide, mais aucun score C4 n'est affiché pour ces données incomplètes. Recommencer avec une nouvelle mission de prévisualisation.",
   },{headers:{"Cache-Control":"private, no-store"}});
  }
  return NextResponse.json({error:"Shadow observation unavailable",officialScoringChanged:false},
   {status:503,headers:{"Cache-Control":"private, no-store"}});
 }
}
