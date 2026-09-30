import type { createAdminClient } from "@/lib/supabase/admin";
import { getPlayerLevelProgress } from "./player-level-v0";

type AdminClient = ReturnType<typeof createAdminClient>;

export type ExpressSessionRewards = {
  xpAwarded: number;
  totalXp: number;
  playerProgress: ReturnType<typeof getPlayerLevelProgress>;
  streak: {
    currentStreak: number;
    longestStreak: number;
    lastActiveDate: string | null;
  };
};

export async function getExpressSessionRewards({
  admin,
  userId,
  missionRunIds,
}: {
  admin: AdminClient;
  userId: string;
  // IDs loaded server-side with both user_id and learning_session_id filters.
  missionRunIds: string[];
}): Promise<ExpressSessionRewards> {
  const sessionRunIds = new Set(missionRunIds);

  async function readXp() {
    let offset = 0;
    let totalXp = 0;
    let xpAwarded = 0;

    // Read every page: PostgREST caps result sizes. Session and lifetime XP
    // use the same immutable facts, including historical 50 XP rewards.
    for (;;) {
      const { data, error } = await admin
        .from("xp_events")
        .select("id, amount, mission_run_id")
        .eq("user_id", userId)
        .order("id", { ascending: true })
        .range(offset, offset + 999);

      if (error || !data) {
        throw error ?? new Error("Unable to load XP events");
      }
      if (data.length === 0) break;

      for (const event of data) {
        const amount = Number(event.amount);
        totalXp += amount;
        if (sessionRunIds.has(event.mission_run_id)) xpAwarded += amount;
      }
      offset += data.length;
    }

    return { xpAwarded, totalXp };
  }

  const [xp, streakResult] = await Promise.all([
    readXp(),
    admin.from("user_streaks")
      .select("current_streak, longest_streak, last_active_date")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  if (streakResult.error) throw streakResult.error;

  return {
    ...xp,
    playerProgress: getPlayerLevelProgress(xp.totalXp),
    streak: {
      currentStreak: streakResult.data?.current_streak ?? 0,
      longestStreak: streakResult.data?.longest_streak ?? 0,
      lastActiveDate: streakResult.data?.last_active_date ?? null,
    },
  };
}
