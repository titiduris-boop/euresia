import { PROFILE_BADGE_DEFINITIONS_V1, buildProfileBadgesV1, type ProfileBadgeFactsV1 } from "@/lib/profile/profile-presentation-v1";
import { getPlayerLevelProgress } from "./player-level-v0";

export type PlayerRewardFactsV1 = ProfileBadgeFactsV1 & { totalXp: number; currentStreak: number };
export type RewardEventCandidateV1 = { eventType: "badge_unlock" | "level_up" | "streak_record"; eventKey: string; badgeKey?: string; fromValue?: number; toValue: number };

export function buildPlayerRewardEventCandidatesV1(previousFacts: PlayerRewardFactsV1, currentFacts: PlayerRewardFactsV1): RewardEventCandidateV1[] {
  const previousLevel = getPlayerLevelProgress(previousFacts.totalXp).level;
  const currentLevel = getPlayerLevelProgress(currentFacts.totalXp).level;
  const previousBadges = buildProfileBadgesV1({ ...previousFacts, level: previousLevel });
  const currentBadges = buildProfileBadgesV1({ ...currentFacts, level: currentLevel });
  const candidates: RewardEventCandidateV1[] = [];
  if (currentLevel > previousLevel) candidates.push({ eventType: "level_up", eventKey: `level:${currentLevel}`, fromValue: previousLevel, toValue: currentLevel });
  for (const definition of PROFILE_BADGE_DEFINITIONS_V1) {
    const before = previousBadges.find((badge) => badge.key === definition.key);
    const after = currentBadges.find((badge) => badge.key === definition.key);
    if (before && after && !before.unlocked && after.unlocked) candidates.push({ eventType: "badge_unlock", eventKey: `badge:${definition.key}`, badgeKey: definition.key, fromValue: before.value, toValue: after.target });
  }
  if (currentFacts.longestStreak > previousFacts.longestStreak && currentFacts.longestStreak >= 2) candidates.push({ eventType: "streak_record", eventKey: `streak-record:${currentFacts.longestStreak}`, fromValue: previousFacts.longestStreak, toValue: currentFacts.longestStreak });
  return candidates;
}

export function orderRewardEventsV1<T extends { eventType: string; badgeKey?: string | null; toValue?: number }>(events: readonly T[]): T[] {
  const badgeOrder = new Map<string, number>(PROFILE_BADGE_DEFINITIONS_V1.map((badge, index) => [badge.key, index]));
  return [...events].sort((a, b) => {
    const typeOrder = (type: string) => type === "level_up" ? 0 : type === "badge_unlock" ? 1 : 2;
    const order = typeOrder(a.eventType) - typeOrder(b.eventType);
    if (order) return order;
    if (a.eventType === "badge_unlock" && b.eventType === "badge_unlock") return (badgeOrder.get(a.badgeKey ?? "") ?? 99) - (badgeOrder.get(b.badgeKey ?? "") ?? 99);
    return (a.toValue ?? 0) - (b.toValue ?? 0);
  });
}
