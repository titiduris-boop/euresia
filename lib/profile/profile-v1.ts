import "server-only";
import { cache } from "react";
import { getCurrentPublicIdentityV1 } from "@/lib/auth/public-identity-v1";
import { getPlayerProgressionV1 } from "@/lib/progression/player-progression-v1";
import { getWeeklyLeagueV1 } from "@/lib/gamification/weekly-league-v1";
import { getFriendsOverviewV1 } from "@/lib/social/friends-v1";
import { getDailyChallengeHistoryV1 } from "@/lib/daily-challenge/daily-challenge-v1";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildProfileOverviewV1, type ProfileBadgeFactsV1 } from "./profile-presentation-v1";
import { buildProfileBadgesV14 } from "./badges-v14";

function numberFact(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new Error("Impossible de lire les statistiques du profil.");
  return value;
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Impossible de lire les statistiques du profil.");
  return value as Record<string, unknown>;
}

/** Private read model for the current authenticated player. Internal IDs stay on the server. */
export const getProfileDashboardV12 = cache(async () => {
  const identity = await getCurrentPublicIdentityV1();
  if (!identity) throw new Error("Authentication required for profile");
  const [progression, achievements, league, friends, dailyHistory, dailyBadgeFacts] = await Promise.all([
    getPlayerProgressionV1(),
    createAdminClient().rpc("get_profile_achievement_facts_v1", { p_user_id: identity.userId }),
    getWeeklyLeagueV1().catch(() => null),
    getFriendsOverviewV1().catch(() => null),
    getDailyChallengeHistoryV1().catch(() => null),
    createAdminClient().rpc("get_profile_daily_badge_facts_v14",{p_actor_id:identity.userId}),
  ]);
  if (achievements.error || !achievements.data || dailyBadgeFacts.error || !dailyBadgeFacts.data)
    throw new Error("Impossible de lire les statistiques du profil.");
  const raw = record(achievements.data);
  const best = raw.best_global_rating == null ? null : Number(raw.best_global_rating);
  const dailyRaw=record(dailyBadgeFacts.data);
  const facts: ProfileBadgeFactsV1 = {
    completedExpressSessions: numberFact(raw.completed_express_sessions),
    totalKnown: progression.knowledge.totalKnown,
    longestStreak: progression.streak.longestStreak,
    level: progression.xp.playerProgress.level,
    bestGlobalRating: best !== null && Number.isFinite(best) ? best : null,
    completedDuels: numberFact(raw.completed_duels), wonDuels: numberFact(raw.won_duels),
  };
  // The existing RPC returns up to seven completed daily challenges. Do not
  // invent a lifetime average or include unfinished sessions.
  const recentScores = (dailyHistory ?? []).map(row => row.score).filter(score => typeof score === "number" && Number.isFinite(score));
  const dailyChallenge = {
    averageScore: recentScores.length ? recentScores.reduce((sum, score) => sum + score, 0) / recentScores.length : null,
    sampleSize: recentScores.length,
  };
  const profileLegacy = buildProfileOverviewV1({ username: identity.username, cultureScore: progression.knowledgeRating.rating,
    currentStreak: progression.streak.currentStreak, xp: { ...progression.xp.playerProgress, level: progression.xp.playerProgress.level },
    totalKnown: progression.knowledge.totalKnown,
    leagueRank: league ? league.standings.find(row => row.isCurrentUser)?.rank ?? null : undefined,
    friends: friends?.friends.length ?? null,
    dailyChallenge,
    facts: { completedExpressSessions: facts.completedExpressSessions, bestGlobalRating: facts.bestGlobalRating,
      completedDuels: facts.completedDuels, wonDuels: facts.wonDuels, longestStreak: facts.longestStreak },
  });
  const profile = {
    ...profileLegacy,
    badges:buildProfileBadgesV14({
      ...facts,
      completedDailyChallenges:numberFact(dailyRaw.completed_daily_challenges),
      perfectDailyChallenges:numberFact(dailyRaw.perfect_daily_challenges),
      dailyCorrectAnswers:numberFact(dailyRaw.daily_correct_answers),
    }),
  };
  return { profile, progression };
});

// Keep the existing service contract while giving the unified dashboard a
// single, request-cached progression snapshot (XP, V4 KR and badges agree).
export const getProfileV1 = cache(async () => (await getProfileDashboardV12()).profile);
