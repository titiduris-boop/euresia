import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const categories=new Set(["unclear","incorrect","difficulty","other"]);
const bad=(status:number,error:string)=>NextResponse.json({error},{status});

export async function POST(request:Request) {
  try {
    const supabase=await createClient();
    const {data:{user},error}=await supabase.auth.getUser();
    if(error||!user)return bad(401,"Connexion nécessaire");
    let payload:unknown;
    try{payload=await request.json();}catch{return bad(400,"Signalement invalide");}
    if(!payload||typeof payload!=="object"||Array.isArray(payload))return bad(400,"Signalement invalide");
    const body=payload as Record<string,unknown>;
    const {source,sourceId,category}=body;
    const comment=typeof body.comment==="string"?body.comment.trim():"";
    if(!["duel","presentation","mission","diagnostic","daily"].includes(String(source))||typeof sourceId!=="string"||!uuid.test(sourceId)
      ||!categories.has(String(category))||comment.length>600)return bad(400,"Signalement invalide");
    const admin=createAdminClient();
    let releaseId:string|undefined,interactionId:string|undefined;
    if(source==="presentation"){
      const {data,error:lookupError}=await admin.from("question_presentations_v2")
        .select("release_id,interaction_id").eq("id",sourceId).eq("user_id",user.id).maybeSingle();
      if(lookupError)return bad(503,"Signalement indisponible");
      releaseId=data?.release_id;interactionId=data?.interaction_id;
    }else if(source==="mission"){
      const runId=body.contextId;
      if(typeof runId!=="string"||!uuid.test(runId))return bad(400,"Contexte de mission invalide");
      const {data:run,error:rError}=await admin.from("mission_runs")
        .select("mission_id,content_release_id").eq("id",runId).eq("user_id",user.id).maybeSingle();
      if(rError)return bad(503,"Signalement indisponible");
      if(run){
        const {data:step,error:sError}=await admin.from("mission_steps")
          .select("mission_id,interaction_id").eq("id",sourceId).eq("mission_id",run.mission_id).maybeSingle();
        if(sError)return bad(503,"Signalement indisponible");
        releaseId=step?.interaction_id?run.content_release_id:undefined;
        interactionId=step?.interaction_id??undefined;
      }
    }else if(source==="diagnostic"){
      const {data:item,error:iError}=await admin.from("diagnostic_items")
        .select("diagnostic_run_id,interaction_id").eq("id",sourceId).maybeSingle();
      if(iError)return bad(503,"Signalement indisponible");
      if(item){
        const {data:run,error:rError}=await admin.from("diagnostic_runs")
          .select("content_release_id").eq("id",item.diagnostic_run_id).eq("user_id",user.id).maybeSingle();
        if(rError)return bad(503,"Signalement indisponible");
        releaseId=run?.content_release_id??undefined;
        interactionId=run?item.interaction_id:undefined;
      }
    }else if(source==="daily"){
      const {data:question,error:qError}=await admin.from("daily_challenge_questions_v1")
        .select("challenge_id,interaction_id").eq("id",sourceId).maybeSingle();
      if(qError)return bad(503,"Signalement indisponible");
      if(question){
        const {data:run,error:rError}=await admin.from("daily_challenge_runs_v1")
          .select("id").eq("challenge_id",question.challenge_id).eq("user_id",user.id).limit(1).maybeSingle();
        if(rError)return bad(503,"Signalement indisponible");
        if(run){
          const {data:challenge,error:cError}=await admin.from("daily_challenges_v1")
            .select("content_release_id").eq("id",question.challenge_id).maybeSingle();
          if(cError)return bad(503,"Signalement indisponible");
          releaseId=challenge?.content_release_id??undefined;
          interactionId=question.interaction_id;
        }
      }
    }else{
      const {data:question,error:qError}=await admin.from("duel_questions")
        .select("duel_id,interaction_id").eq("id",sourceId).maybeSingle();
      if(qError)return bad(503,"Signalement indisponible");
      if(question){
        const {data:duel,error:dError}=await admin.from("duels")
          .select("content_release_id,challenger_id,opponent_id").eq("id",question.duel_id).maybeSingle();
        if(dError)return bad(503,"Signalement indisponible");
        if(duel && (duel.challenger_id===user.id || duel.opponent_id===user.id)){
          releaseId=duel.content_release_id;interactionId=question.interaction_id;
        }
      }
    }
    if(!releaseId||!interactionId)return bad(404,"Question introuvable");
    // Bound abuse across different questions. One category per question is also
    // deduplicated by the database's unique constraint.
    const cutoff=new Date(Date.now()-60*60*1000).toISOString();
    const {count,error:limitError}=await admin.from("question_reports_v1")
      .select("id",{count:"exact",head:true}).eq("reporter_id",user.id).gte("created_at",cutoff);
    if(limitError)return bad(503,"Signalement indisponible");
    if((count??0)>=20)return bad(429,"Limite de signalements atteinte. Réessaie plus tard.");
    // A report has no bearing on grading or existing player attempts.
    const {error:insertError}=await admin.from("question_reports_v1").upsert({
      reporter_id:user.id,source,source_id:sourceId,release_id:releaseId,
      interaction_id:interactionId,category,comment
    },{onConflict:"reporter_id,source,source_id,category",ignoreDuplicates:true});
    if(insertError){
      console.error("Question report storage error",insertError.code);
      return bad(503,"Signalement momentanément indisponible");
    }
    return NextResponse.json({ok:true});
  }catch{
    return bad(503,"Signalement momentanément indisponible");
  }
}
