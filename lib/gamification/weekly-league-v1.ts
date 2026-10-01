import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type WeeklyLeagueV1 = {
  startsAt: string;
  endsAt: string;
  tierLevel: number | null;
  participants: number;
  standings: {
    rank: number;
    leaguePoints: number;
    displayName: string;
    isCurrentUser: boolean;
    zone: "promotion" | "maintien" | "relegation";
  }[];
};

// Internal identity stays on the server, never in props/HTML/browser payloads.
export type WeeklyLeagueFactsV1 = Omit<WeeklyLeagueV1, "standings"> & {
  standings: (WeeklyLeagueV1["standings"][number] & { userId: string })[];
};

export function presentWeeklyLeagueV1(facts: WeeklyLeagueFactsV1): WeeklyLeagueV1 {
  return {
    startsAt: facts.startsAt, endsAt: facts.endsAt, tierLevel: facts.tierLevel,
    participants: facts.participants,
    standings: facts.standings.map(row => ({
      rank: row.rank, leaguePoints: row.leaguePoints, displayName: row.displayName,
      isCurrentUser: row.isCurrentUser, zone: row.zone,
    })),
  };
}

/** The database owns eligibility, UTC boundaries, allocation and amounts. */
export async function ensureExpressSessionLeaguePointsV1({ admin, userId, sessionId }: {
  admin: ReturnType<typeof createAdminClient>;
  userId: string;
  sessionId: string;
}): Promise<number> {
  const { data, error } = await admin.rpc("ensure_express_session_league_points_v1", {
    p_user_id: userId,
    p_learning_session_id: sessionId,
  }).single<{ league_points_awarded: number }>();
  if (error) throw error;
  if (!data) throw new Error("Unable to ensure League points");
  return Number(data.league_points_awarded);
}

/** Authenticated identity only: no caller-supplied group or player identifier. */
export async function getWeeklyLeagueV1(): Promise<WeeklyLeagueV1> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("Authentication required for weekly league");
  const { data, error } = await createAdminClient().rpc("get_weekly_league_v1", { p_user_id: user.id });
  if (error) throw error;
  if (!data) throw new Error("Unable to load weekly league");
  return presentWeeklyLeagueV1(data as WeeklyLeagueFactsV1);
}
