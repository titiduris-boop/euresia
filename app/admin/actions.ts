"use server";
import {revalidatePath} from "next/cache";
import {getAdminActorV1} from "@/lib/admin/admin-access-v1";
import {createAdminClient} from "@/lib/supabase/admin";

const allowed=new Set(["open","reviewing","resolved","dismissed"]);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function setReportStatusV1(reportId:string,status:string){
  const actor=await getAdminActorV1();
  if(!actor)return {ok:false,error:"Accès refusé"};
  if(!uuid.test(reportId)||!allowed.has(status))return {ok:false,error:"Paramètres invalides"};
  const admin=createAdminClient();
  const {data:original,error:readError}=await admin.from("question_reports_v1")
    .select("id,status").eq("id",reportId).single();
  if(readError||!original)return {ok:false,error:"Signalement introuvable"};
  if(original.status===status)return {ok:true,error:null};
  const {data:updated,error:updateError}=await admin.from("question_reports_v1")
    .update({status,updated_at:new Date().toISOString()})
    .eq("id",reportId).eq("status",original.status).select("id").maybeSingle();
  if(updateError||!updated)return {ok:false,error:"Signalement modifié entre-temps, actualise la page"};
  const {error:auditError}=await admin.from("admin_audit_log_v1").insert({
    actor_id:actor.id,action:"question_report.status_changed",
    target_type:"question_report",target_id:reportId,
    metadata:{from:original.status,to:status}
  });
  if(auditError){
    // Fail safely rather than claiming a fully audited action.
    console.error("admin audit write failed",auditError.code);
    return {ok:false,error:"Statut modifié, journalisation indisponible : contacte l'administrateur"};
  }
  revalidatePath("/admin");
  return {ok:true,error:null};
}
