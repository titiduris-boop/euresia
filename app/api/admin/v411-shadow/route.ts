import {NextResponse} from "next/server";
import {getAdminActorV1} from "@/lib/admin/admin-access-v1";
import {createAdminClient} from "@/lib/supabase/admin";
import {calculateVerifiedShadowV412,assertCompleteShadowRunCoverageV412} from "@/lib/learning/v412-shadow-projection";
import {readExactByIdV413,readManyByKeysV413,V413_MAX_SHADOW_EVENTS} from "@/lib/learning/v413-bounded-shadow-read";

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
    .eq("user_id",actor.id)
    .order("observed_at").order("attempt_id").limit(V413_MAX_SHADOW_EVENTS+1);
  if(eventsError||!events||events.length>V413_MAX_SHADOW_EVENTS)
   throw new Error("Unbounded shadow cohort (V4.13 hard limit)");
  if(events.length===0)
   return NextResponse.json({mode:"shadow",eventsValidated:0,officialScoringChanged:false,
     note:"No new V4.11 evidence; previous V0.1 attempts cannot be retroactively reconstructed."},
     {headers:{"Cache-Control":"private, no-store"}});
  const unique=(values:string[])=>[...new Set(values)];
  // Chunk id queries to avoid long PostgREST URLs and silent 1,000-row caps.
  // The exact reader refuses any absent, duplicated or foreign attempt/receipt.
  const [attempts,presentations]=await Promise.all([
   readExactByIdV413(events.map(e=>e.attempt_id),async ids=>
    await admin.from("attempts")
     .select("id,user_id,mission_run_id,mission_step_id,interaction_id,knowledge_node_id,content_release_id,v411_presentation_id,interaction_type,interaction_difficulty,is_correct,hint_used,attempt_number,created_at")
     .eq("user_id",actor.id).in("id",ids)
   ),
   readExactByIdV413(events.map(e=>e.presentation_id),async ids=>
    await admin.from("v411_mission_presentations")
     .select("id,user_id,mission_run_id,mission_step_id,interaction_id,release_id,public_question,public_content_digest,proof_version,issued_at")
     .eq("user_id",actor.id).in("id",ids)
   ),
  ]);
  const issuedRunIds=unique(presentations.map(p=>p.mission_run_id));
  // Read every canonical answer in these runs. Unattested V0 fallbacks make
  // the entire experimental replay ineligible, never a partial V4 score.
  const allRunAnswers=await readManyByKeysV413(issuedRunIds,async ids=>
   await admin.from("attempts")
    .select("id,mission_run_id,mission_step_id,v411_presentation_id")
    .eq("user_id",actor.id).in("mission_run_id",ids)
  );
  assertCompleteShadowRunCoverageV412(events.map(e=>e.attempt_id),issuedRunIds,allRunAnswers);

  const nodeIds=unique(attempts.map(a=>a.knowledge_node_id));
  const stepIds=unique(presentations.map(p=>p.mission_step_id));
  const releaseIds=unique(presentations.map(p=>p.release_id));
  const [nodes,steps,legacyResult]=await Promise.all([
   readExactByIdV413(nodeIds,async ids=>
    await admin.from("knowledge_nodes").select("id,chapter_id,importance").in("id",ids)
   ),
   readExactByIdV413(stepIds,async ids=>
    await admin.from("mission_steps").select("id,role").in("id",ids)
   ),
   admin.from("user_global_ratings").select("rating,model_version")
    .eq("user_id",actor.id).maybeSingle(),
  ]);
  if(legacyResult.error)throw new Error("Official comparison unavailable");

  // Resolve interaction versions per release, not a cross-product of every
  // release and interaction. No trusted content-version is ever inferred.
  const versions: Array<{release_id:string;interaction_id:string;knowledge_node_id:string}>=[];
  for(const releaseId of releaseIds){
   const interactionIds=unique(presentations.filter(p=>p.release_id===releaseId).map(p=>p.interaction_id));
   const releaseVersions=await readManyByKeysV413(interactionIds,async ids=>
    await admin.from("interaction_versions_v2")
     .select("release_id,interaction_id,knowledge_node_id")
     .eq("release_id",releaseId).in("interaction_id",ids)
   );
   versions.push(...releaseVersions);
  }
  const chapters=await readExactByIdV413(unique(nodes.map(n=>n.chapter_id)),async ids=>
   await admin.from("chapters").select("id,theme_id").in("id",ids)
  );
  const themes=await readExactByIdV413(unique(chapters.map(c=>c.theme_id)),async ids=>
   await admin.from("themes").select("id,domain_id").in("id",ids)
  );
  const result=calculateVerifiedShadowV412({
   actorId:actor.id,
   events,attempts,presentations,nodes,chapters,themes,
   steps,versions,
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
