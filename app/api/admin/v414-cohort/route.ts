import {NextResponse} from "next/server";
import {getAdminActorV1} from "@/lib/admin/admin-access-v1";
import {createAdminClient} from "@/lib/supabase/admin";
import {v414PilotEnvironmentEnabled} from "@/lib/learning/v414-pilot-access";

/** Aggregates only. Raw answer contents and player identities are never returned. */
export async function GET(){
 const headers={"Cache-Control":"private, no-store"};
 if(!v414PilotEnvironmentEnabled())
  return NextResponse.json({error:"Pilote indisponible"},{status:404,headers});
 const actor=await getAdminActorV1();
 if(!actor||!["owner","admin"].includes(actor.role))
  return NextResponse.json({error:"Non autorisé"},{status:403,headers});
 try{
  const admin=createAdminClient();
  const {data:report,error}=await admin.rpc("v414_cohort_report");
  if(error||!report||typeof report!=="object"||Array.isArray(report)||
     report.version!=="v4.14-cohort-readiness-1"||!Array.isArray(report.domains)||
     report.domains.length!==7||!Array.isArray(report.formatDifficulty)||
     report.formatDifficulty.length!==15)
   throw new Error("Aggregate report unavailable");
  let invitees:Array<{username:string;status:string}>=[];
  if(actor.role==="owner"){
   const {data:rows,error:inviteError}=await admin.from("v414_pilot_invites")
    .select("user_id,status").order("invited_at",{ascending:false}).limit(101);
   if(inviteError||!rows||rows.length>100)throw new Error("Invitation cohort exceeds bound");
   if(rows.length){
    const {data:profiles,error:profileError}=await admin.from("profiles")
      .select("id,username").in("id",rows.map(r=>r.user_id));
    if(profileError||!profiles)throw new Error("Pseudonym lookup unavailable");
    const names=new Map(profiles.map(p=>[p.id,p.username]));
    invitees=rows.map(r=>({
      username:names.get(r.user_id)??"Profil indisponible",status:r.status,
    }));
   }
  }
  return NextResponse.json({
    ...report,
    owner:actor.role==="owner",
    invitees,
    experimentalOnly:true,
    officialScoringChanged:false,
    eligibility:{
      initialExplorationPlayerTarget:10,
      distinctKnowledgePerDomainTarget:8,
      minimumFormatDifficultyCells:15,
      holdoutCalibrated:false,
      independentReliabilityValidated:false,
      scoringV4ProductionAllowed:false,
    },
    note:"Objectifs exploratoires, non une validation statistique. Des données futures réelles et indépendantes sont nécessaires.",
  },{headers});
 }catch(error){
  console.error("V4.14 aggregate unavailable",error instanceof Error?error.message:"Unknown");
  return NextResponse.json({error:"Tableau de cohorte temporairement indisponible"},{status:503,headers});
 }
}
