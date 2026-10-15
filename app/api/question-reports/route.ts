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
    if(!["duel","presentation"].includes(String(source))||typeof sourceId!=="string"||!uuid.test(sourceId)
      ||!categories.has(String(category))||comment.length>600)return bad(400,"Signalement invalide");
    const admin=createAdminClient();
    let releaseId:string|undefined,interactionId:string|undefined;
    if(source==="presentation"){
      const {data,error:lookupError}=await admin.from("question_presentations_v2")
        .select("release_id,interaction_id").eq("id",sourceId).eq("user_id",user.id).maybeSingle();
      if(lookupError)return bad(503,"Signalement indisponible");
      releaseId=data?.release_id;interactionId=data?.interaction_id;
    }else{
      const {data:question,error:qError}=await admin.from("duel_questions")
        .select("duel_id,interaction_id").eq("id",sourceId).maybeSingle();
      if(qError)return bad(503,"Signalement indisponible");
      if(question){
        const {data:duel,error:dError}=await admin.from("duels")
          .select("content_release_id").eq("id",question.duel_id)
          .or(`challenger_id.eq.${user.id},opponent_id.eq.${user.id}`).maybeSingle();
        if(dError)return bad(503,"Signalement indisponible");
        releaseId=duel?.content_release_id;interactionId=duel?question.interaction_id:undefined;
      }
    }
    if(!releaseId||!interactionId)return bad(404,"Question introuvable");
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
