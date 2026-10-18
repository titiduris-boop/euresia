import "server-only";
import {v415OfficialScoringEnabled} from "./v415-official-scoring-policy";
import {v414CanCapture} from "./v414-pilot-access";
import type {createAdminClient} from "@/lib/supabase/admin";

/**
 * One switch for official read + new mission proof issuance in V4.15.
 * Disabling the switch restores V0.1 presentation without touching data.
 */
export function v415IsOfficialScoring(){
 return v415OfficialScoringEnabled({
  vercelEnv:process.env.VERCEL_ENV,
  setting:process.env.V415_OFFICIAL_SCORING_V4,
 });
}

export async function v415CanCapture(
 admin:ReturnType<typeof createAdminClient>,userId:string
):Promise<boolean>{
 if(v415IsOfficialScoring())return true;
 return v414CanCapture(admin,userId);
}
