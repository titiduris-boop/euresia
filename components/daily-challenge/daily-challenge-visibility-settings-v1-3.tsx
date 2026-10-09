import { getDailyChallengeVisibilityV13 } from "@/lib/daily-challenge/daily-challenge-leaderboard-v1-3";
import { DailyChallengeVisibilityV13 } from "./daily-challenge-visibility-v1-3";

export async function DailyChallengeVisibilitySettingsV13() {
  const visible = await getDailyChallengeVisibilityV13().catch(() => null);
  return <DailyChallengeVisibilityV13 initialVisible={visible} />;
}
