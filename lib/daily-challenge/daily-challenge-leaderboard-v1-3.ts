import "server-only";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEuresiaChallengeDateV1 } from "@/lib/daily-challenge/daily-challenge-date-v1";
import { previousChallengeDateV13, projectYesterdayLeaderboardV13 } from "./daily-challenge-leaderboard-model-v1-3";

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
export async function getDailyChallengeVisibilityV13() {
  const value = await invoke("get_daily_challenge_visibility_v1_3");
  if (typeof value !== "boolean") throw new Error("Préférence indisponible.");
  return value;
}
export async function setDailyChallengeVisibilityV13(showUsername: boolean) {
  if (typeof showUsername !== "boolean") throw new Error("Préférence invalide.");
  const result = await invoke("set_daily_challenge_visibility_v1_3", { p_show_username: showUsername });
  if (result !== showUsername) throw new Error("Préférence non enregistrée.");
  return showUsername;
}
