import "server-only";
import { getCurrentPublicIdentityV1 } from "@/lib/auth/public-identity-v1";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentPlayerRewardFactsV1 } from "./player-reward-facts-v1";
import { buildPlayerRewardEventCandidatesV1, orderRewardEventsV1, type PlayerRewardFactsV1 } from "./player-reward-events-v1";

const ZERO_FACTS: PlayerRewardFactsV1 = { completedExpressSessions: 0, totalKnown: 0, longestStreak: 0, level: 1, bestGlobalRating: null, completedDuels: 0, wonDuels: 0, totalXp: 0, currentStreak: 0 };
function decodeState(value: Record<string, unknown>): PlayerRewardFactsV1 {
  return { completedExpressSessions: Number(value.completed_express_sessions), totalKnown: Number(value.total_known), longestStreak: Number(value.longest_streak), level: 1,
    bestGlobalRating: value.best_global_rating == null ? null : Number(value.best_global_rating), completedDuels: Number(value.completed_duels), wonDuels: Number(value.won_duels), totalXp: Number(value.total_xp), currentStreak: 0 };
}

export async function syncPlayerRewardEventsV1() {
  const identity = await getCurrentPublicIdentityV1();
  if (!identity) throw new Error("Authentication required for rewards");
  const admin = createAdminClient();
  const [facts, stateResult] = await Promise.all([
    getCurrentPlayerRewardFactsV1(),
    admin.from("player_reward_state_v1").select("completed_express_sessions,total_known,longest_streak,total_xp,best_global_rating,completed_duels,won_duels").eq("user_id", identity.userId).maybeSingle(),
  ]);
  if (stateResult.error) throw stateResult.error;
  const previousFacts = stateResult.data ? decodeState(stateResult.data) : ZERO_FACTS;
  const candidates = buildPlayerRewardEventCandidatesV1(previousFacts, facts);
  const { error } = await admin.rpc("advance_player_reward_state_v1", {
    p_user_id: identity.userId,
    p_facts: { completed_express_sessions: facts.completedExpressSessions, total_known: facts.totalKnown, longest_streak: facts.longestStreak, total_xp: facts.totalXp, best_global_rating: facts.bestGlobalRating, completed_duels: facts.completedDuels, won_duels: facts.wonDuels },
    p_events: candidates.map((candidate) => ({
      event_type: candidate.eventType,
      event_key: candidate.eventKey,
      badge_key: candidate.badgeKey ?? null,
      from_value: candidate.fromValue ?? null,
      to_value: candidate.toValue,
    })),
  });
  if (error) throw error;
  return { userId: identity.userId, facts };
}

export async function getPendingRewardEventsV1() {
  const { userId } = await syncPlayerRewardEventsV1();
  const { data, error } = await createAdminClient().from("player_reward_events_v1").select("id,event_type,event_key,badge_key,from_value,to_value,created_at").eq("user_id", userId).is("seen_at", null).order("created_at", { ascending: true });
  if (error) throw error;
  const events = orderRewardEventsV1((data ?? []).map((row) => ({ id: row.id, eventType: row.event_type, badgeKey: row.badge_key, fromValue: row.from_value == null ? null : Number(row.from_value), toValue: Number(row.to_value), createdAt: row.created_at })));
  return events.map(({ id, eventType, badgeKey, fromValue, toValue }) => ({ id, type: eventType, badgeKey, fromValue, toValue }));
}
