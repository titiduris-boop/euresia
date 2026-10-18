import type { ProfileBadgeCategoryV14, ProfileBadgeViewV14 } from "./badges-v14";
export const PROFILE_BADGE_DEFINITIONS_V1 = [
  { key: "first-session", title: "Étincelle", asset: "/brand/badges/profile-v1/badge-etincelle.webp", description: "Termine ta première Session Express.", target: 1, unit: "session Express", value: (f: ProfileBadgeFactsV1) => f.completedExpressSessions, progressLabel: (v: number, t: number) => `${v} / ${t} session Express` },
  { key: "knowledge-10", title: "Curieux", asset: "/brand/badges/profile-v1/badge-curieux.webp", description: "Découvre 10 connaissances.", target: 10, unit: "connaissance", value: (f: ProfileBadgeFactsV1) => f.totalKnown, progressLabel: (v: number, t: number) => `${v} / ${t} connaissances` },
  { key: "knowledge-25", title: "Explorateur", asset: "/brand/badges/profile-v1/badge-explorateur.webp", description: "Découvre 25 connaissances.", target: 25, unit: "connaissance", value: (f: ProfileBadgeFactsV1) => f.totalKnown, progressLabel: (v: number, t: number) => `${v} / ${t} connaissances` },
  { key: "knowledge-50", title: "Bibliothèque vivante", asset: "/brand/badges/profile-v1/badge-bibliotheque-vivante.webp", description: "Découvre 50 connaissances.", target: 50, unit: "connaissance", value: (f: ProfileBadgeFactsV1) => f.totalKnown, progressLabel: (v: number, t: number) => `${v} / ${t} connaissances` },
  { key: "streak-3", title: "Régulier", asset: "/brand/badges/profile-v1/badge-regulier.webp", description: "Atteins une série de 3 jours.", target: 3, unit: "jour", value: (f: ProfileBadgeFactsV1) => f.longestStreak, progressLabel: (v: number, t: number) => `Record : ${v} / ${t} jours` },
  { key: "streak-7", title: "Semaine parfaite", asset: "/brand/badges/profile-v1/badge-semaine-parfaite.webp", description: "Atteins une série de 7 jours.", target: 7, unit: "jour", value: (f: ProfileBadgeFactsV1) => f.longestStreak, progressLabel: (v: number, t: number) => `Record : ${v} / ${t} jours` },
  { key: "level-5", title: "Montée en puissance", asset: "/brand/badges/profile-v1/badge-montee-en-puissance.webp", description: "Atteins le niveau 5.", target: 5, unit: "niveau", value: (f: ProfileBadgeFactsV1) => f.level, progressLabel: (v: number, t: number) => `Niveau ${v} / ${t}` },
  { key: "culture-score-500", title: "Esprit affûté", asset: "/brand/badges/profile-v1/badge-esprit-affute.webp", description: "Atteins 500 de Score de culture.", target: 500, unit: "point", value: (f: ProfileBadgeFactsV1) => f.bestGlobalRating ?? 0, progressLabel: (v: number, t: number) => `Meilleur score : ${v} / ${t}` },
  { key: "duel-1", title: "Duelliste", asset: "/brand/badges/profile-v1/badge-duelliste.webp", description: "Termine ton premier Duel.", target: 1, unit: "Duel", value: (f: ProfileBadgeFactsV1) => f.completedDuels, progressLabel: (v: number, t: number) => `${v} / ${t} Duel` },
  { key: "duel-wins-3", title: "Challenger", asset: "/brand/badges/profile-v1/badge-challenger.webp", description: "Remporte 3 Duels.", target: 3, unit: "victoire", value: (f: ProfileBadgeFactsV1) => f.wonDuels, progressLabel: (v: number, t: number) => `${v} / ${t} victoire${v === 1 ? "" : "s"}` },
] as const;

export type ProfileBadgeFactsV1 = { completedExpressSessions: number; totalKnown: number; longestStreak: number; level: number; bestGlobalRating: number | null; completedDuels: number; wonDuels: number };
export type ProfileOverviewV1 = {
  identity: { username: string | null };
  primaryStats: { cultureScore: number | null; level: number; currentStreak: number };
  xpProgress: { totalXp: number; currentLevelXp: number; nextLevelXp: number; progress: number };
  secondaryStats: { known: number; expressSessions: number; mastered?: number; dailyAverageScore: number | null; dailyChallengeSample: number; leagueRank: number | null | undefined; friends: number | null; completedDuels: number; wonDuels: number };
  badges: ProfileBadgeViewV14[];
};

export function buildProfileBadgesV1(facts: ProfileBadgeFactsV1):ProfileBadgeViewV14[] {
  return PROFILE_BADGE_DEFINITIONS_V1.map(definition => {
    const raw = definition.value(facts);
    const value = Math.max(0, raw);
    const key=definition.key;
    const category:ProfileBadgeCategoryV14=key.startsWith("knowledge-")?"knowledge"
      :key.startsWith("streak-")?"streak":key.startsWith("level-")?"level"
      :key.startsWith("duel-")?"duels":"sessions";
    return { key, title: definition.title, asset: definition.asset, icon:null,category,description: definition.description,
      unlocked: value >= definition.target, value: Math.min(value, definition.target), target: definition.target,
      progress: Math.min(1, Math.max(0, value / definition.target)), progressLabel: definition.progressLabel(Math.min(value, definition.target), definition.target) };
  });
}

export function buildProfileOverviewV1(input: { username: string | null; cultureScore: number | null; currentStreak: number; xp: ProfileOverviewV1["xpProgress"] & { level: number }; totalKnown: number; leagueRank: number | null | undefined; friends: number | null; dailyChallenge?: { averageScore: number | null; sampleSize: number }; facts: Omit<ProfileBadgeFactsV1, "totalKnown" | "level" | "longestStreak"> & { longestStreak: number } }): ProfileOverviewV1 {
  const badgeFacts = { ...input.facts, totalKnown: input.totalKnown, level: input.xp.level, longestStreak: input.facts.longestStreak };
  return { identity: { username: input.username }, primaryStats: { cultureScore: input.cultureScore, level: input.xp.level, currentStreak: input.currentStreak },
    xpProgress: { totalXp: input.xp.totalXp, currentLevelXp: input.xp.currentLevelXp, nextLevelXp: input.xp.nextLevelXp, progress: input.xp.progress },
    secondaryStats: {
      known: input.totalKnown,
      expressSessions: input.facts.completedExpressSessions,
      dailyAverageScore: input.dailyChallenge && input.dailyChallenge.sampleSize > 0 && input.dailyChallenge.averageScore !== null && Number.isFinite(input.dailyChallenge.averageScore)
        ? input.dailyChallenge.averageScore : null,
      dailyChallengeSample: input.dailyChallenge ? Math.max(0, Math.trunc(input.dailyChallenge.sampleSize)) : 0,
      leagueRank: input.leagueRank, friends: input.friends,
      completedDuels: input.facts.completedDuels, wonDuels: input.facts.wonDuels,
    }, badges: buildProfileBadgesV1(badgeFacts) };
}
