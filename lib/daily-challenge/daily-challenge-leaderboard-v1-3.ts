import "server-only";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEuresiaChallengeDateV1 } from "@/lib/daily-challenge/daily-challenge-date-v1";
import { previousChallengeDateV13, projectYesterdayLeaderboardV13 } from "./daily-challenge-leaderboard-model-v1-3";
import {projectYesterdayTimedLeaderboardV15,timedLeaderboardEnabledV15} from "./daily-challenge-leaderboard-v1-5";

async function invoke(name: string, args: Record<string, unknown> = {}) {
  const { data: { user }, error } = await getRequestUserV1();
  if (error || !user) throw new Error("Connexion requise.");
  const result = await createAdminClient().rpc(name, { ...args, p_actor_id: user.id });
  if (result.error) throw new Error("Classement momentanément indisponible.");
  return result.data as unknown;
}
export async function getYesterdayLeaderboardV13() {
  const expectedDate = previousChallengeDateV13(getEuresiaChallengeDateV1());
  return projectYesterdayLeaderboardV13(await invoke("get_daily_challenge_yesterday_leaderboard_v1_3"), expectedDate);
}

/** Existing rank-only reader retained for backward compatibility. */
export async function getYesterdayLeaderboardV15(){
  if(!timedLeaderboardEnabledV15({flag:process.env.V14_TIMED_DAILY_LEADERBOARD,vercelEnv:process.env.VERCEL_ENV}))
    return getYesterdayLeaderboardV13();
  const expectedDate=previousChallengeDateV13(getEuresiaChallengeDateV1());
  return projectYesterdayTimedLeaderboardV15(await invoke("get_daily_challenge_yesterday_leaderboard_v1_5"),expectedDate);
}
