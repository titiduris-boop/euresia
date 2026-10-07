import "server-only";
import { getCurrentPublicIdentityV1 } from "@/lib/auth/public-identity-v1";
import { getPlayerProgressionV1 } from "@/lib/progression/player-progression-v1";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PlayerRewardFactsV1 } from "./player-reward-events-v1";

export async function getCurrentPlayerRewardFactsV1(): Promise<PlayerRewardFactsV1> {
  const identity = await getCurrentPublicIdentityV1();
  if (!identity) throw new Error("Authentication required for rewards");
  const [progression, achievementFacts] = await Promise.all([
    getPlayerProgressionV1(),
    createAdminClient().rpc("get_profile_achievement_facts_v1", { p_user_id: identity.userId }),
  ]);
  if (achievementFacts.error || !achievementFacts.data) throw achievementFacts.error ?? new Error("Unable to read reward facts");
  const raw = achievementFacts.data as Record<string, unknown>;
  const known = (value: unknown) => { const number = Number(value ?? 0); if (!Number.isFinite(number) || number < 0) throw new Error("Invalid reward fact"); return number; };
  return {
    completedExpressSessions: known(raw.completed_express_sessions), totalKnown: progression.knowledge.totalKnown,
    longestStreak: progression.streak.longestStreak, level: progression.xp.playerProgress.level,
    bestGlobalRating: raw.best_global_rating == null ? null : known(raw.best_global_rating),
    completedDuels: known(raw.completed_duels), wonDuels: known(raw.won_duels),
    totalXp: progression.xp.totalXp, currentStreak: progression.streak.currentStreak,
  };
}
