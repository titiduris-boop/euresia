import {NextResponse} from "next/server";
import {getAdminActorV1} from "@/lib/admin/admin-access-v1";
import {createAdminClient} from "@/lib/supabase/admin";
import {v414PilotEnvironmentEnabled,v414SameOrigin} from "@/lib/learning/v414-pilot-access";

const headers={"Cache-Control":"private, no-store"};
/** Owner-only invitation; specifying a pseudonym never automatically starts V4 capture. */
export async function POST(request:Request){
 if(!v414PilotEnvironmentEnabled()||process.env.V414_PILOT_ENABLED!=="1")
  return NextResponse.json({error:"Pilote indisponible"},{status:404,headers});
 const actor=await getAdminActorV1();
 if(!actor||actor.role!=="owner")
  return NextResponse.json({error:"Non autorisé"},{status:403,headers});
 if(!v414SameOrigin(request))
  return NextResponse.json({error:"Origine refusée"},{status:403,headers});
 let username:unknown;
 try {const body=await request.json();username=body?.username}
 catch {return NextResponse.json({error:"Requête invalide"},{status:400,headers})}
 if(typeof username!=="string"||username.trim()!==username||
    username.length<2||username.length>60||
    !/^[\p{L}\p{N}_.-]+$/u.test(username))
  return NextResponse.json({error:"Pseudo invalide"},{status:400,headers});
 const admin=createAdminClient();
 const {data:profile,error:profileError}=await admin.from("profiles")
  .select("id,username").eq("username",username).maybeSingle();
 if(profileError||!profile)
  return NextResponse.json({error:"Aucun joueur avec ce pseudo exact"},{status:404,headers});
 const {data:existing,error:existingError}=await admin.from("v414_pilot_invites")
  .select("status").eq("user_id",profile.id).maybeSingle();
 if(existingError)return NextResponse.json({error:"Invitation indisponible"},{status:503,headers});
 if(existing?.status==="active")
  return NextResponse.json({username:profile.username,status:"active",alreadyInvited:true},{headers});
 const now=new Date().toISOString();
 const {error:writeError}=existing
  ?await admin.from("v414_pilot_invites")
    .update({status:"invited",consented_at:null,invited_at:now,changed_at:now})
    .eq("user_id",profile.id)
  :await admin.from("v414_pilot_invites")
    .insert({user_id:profile.id,invited_by:actor.id,status:"invited"});
 if(writeError)return NextResponse.json({error:"Invitation indisponible"},{status:503,headers});
 return NextResponse.json({username:profile.username,status:"invited",
   next:"Transmettre /v4-pilot au joueur. Sa collecte est désactivée jusqu'à son acceptation explicite."},
   {headers});
}
