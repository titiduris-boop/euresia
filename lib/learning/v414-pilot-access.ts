import "server-only";
import type {createAdminClient} from "@/lib/supabase/admin";
import {v414CaptureAllowed} from "./v414-pilot-policy";
type Admin=ReturnType<typeof createAdminClient>;

export function v414PilotEnvironmentEnabled(){
 return process.env.VERCEL_ENV==="preview" &&
        process.env.V411_CAPTURE_ENABLED==="1" &&
        process.env.V411_CAPTURE_SCOPE==="admin";
}

export async function v414CanCapture(admin:Admin,userId:string):Promise<boolean>{
 if(!v414PilotEnvironmentEnabled())return false;
 const {data:member,error:memberError}=await admin.from("admin_members_v1")
  .select("role").eq("user_id",userId).maybeSingle();
 if(memberError)return false;
 if(member?.role==="owner"||member?.role==="admin")return true;
 if(process.env.V414_PILOT_ENABLED!=="1")return false;
 const {data:invite,error}=await admin.from("v414_pilot_invites")
  .select("status,consented_at").eq("user_id",userId).maybeSingle();
 if(error)return false;
 return v414CaptureAllowed({
   vercelEnv:process.env.VERCEL_ENV,
   captureFlag:process.env.V411_CAPTURE_ENABLED,
   captureScope:process.env.V411_CAPTURE_SCOPE,
   pilotFlag:process.env.V414_PILOT_ENABLED,
   memberRole:member?.role??null,
   invitedStatus:invite?.status??null,
   consentedAt:invite?.consented_at??null,
 });
}

/** Only the same origin may change a preview tester's consent/invitation. */
export function v414SameOrigin(request:Request):boolean{
 const origin=request.headers.get("origin");
 if(!origin)return false;
 try{return new URL(origin).origin===new URL(request.url).origin}
 catch{return false}
}
