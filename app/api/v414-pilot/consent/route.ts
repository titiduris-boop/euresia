import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {v414PilotEnvironmentEnabled,v414SameOrigin} from "@/lib/learning/v414-pilot-access";

const headers={"Cache-Control":"private, no-store"};
async function currentUser(){
 const client=await createClient();
 const {data:{user}}=await client.auth.getUser();
 return user;
}

/** Invitation status is only ever disclosed to its own authenticated account. */
export async function GET(){
 if(!v414PilotEnvironmentEnabled()||process.env.V414_PILOT_ENABLED!=="1")
  return NextResponse.json({error:"Pilote indisponible"},{status:404,headers});
 const user=await currentUser();
 if(!user)return NextResponse.json({error:"Connexion requise"},{status:401,headers});
 const {data,error}=await createAdminClient().from("v414_pilot_invites")
  .select("status,invited_at,consented_at").eq("user_id",user.id).maybeSingle();
 if(error)return NextResponse.json({error:"Lecture indisponible"},{status:503,headers});
 return NextResponse.json({status:data?.status??"not_invited",
    invitedAt:data?.invited_at??null,consentedAt:data?.consented_at??null},
  {headers});
}

/** Voluntary opt-in/withdrawal never changes canonical V0.1 attempts. */
export async function POST(request:Request){
 if(!v414PilotEnvironmentEnabled()||process.env.V414_PILOT_ENABLED!=="1")
  return NextResponse.json({error:"Pilote indisponible"},{status:404,headers});
 if(!v414SameOrigin(request))
  return NextResponse.json({error:"Origine refusée"},{status:403,headers});
 const user=await currentUser();
 if(!user)return NextResponse.json({error:"Connexion requise"},{status:401,headers});
 let action:unknown;
 try{const body=await request.json();action=body?.action}
 catch{return NextResponse.json({error:"Requête invalide"},{status:400,headers})}
 if(action!=="accept"&&action!=="withdraw")
  return NextResponse.json({error:"Action invalide"},{status:400,headers});
 const admin=createAdminClient();
 const {data:invitation,error:readError}=await admin.from("v414_pilot_invites")
  .select("status").eq("user_id",user.id).maybeSingle();
 if(readError||!invitation)return NextResponse.json({error:"Invitation nécessaire"},{status:404,headers});
 const now=new Date().toISOString();
 const {data,error}=await admin.from("v414_pilot_invites")
  .update({status:action==="accept"?"active":"withdrawn",
    consented_at:action==="accept"?now:null,changed_at:now})
  .eq("user_id",user.id).select("status,consented_at").single();
 if(error||!data)return NextResponse.json({error:"Modification impossible"},{status:503,headers});
 return NextResponse.json({
   status:data.status,consentedAt:data.consented_at,
   note:action==="withdraw"?"La capture V4 est désactivée pour vos prochaines réponses. Les parties V0.1 continuent normalement.":"La capture V4 est activée sur cette prévisualisation seulement.",
 },{headers});
}
