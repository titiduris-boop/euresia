/**
 * Seven full days between completed deep analyses. This pure policy is for
 * presentation only. PostgreSQL repeats the check atomically at creation.
 */
export const DEEP_ANALYSIS_RETAKE_WAIT_MS_V17 = 7 * 24 * 60 * 60 * 1000;
export type DeepRetakeAvailabilityV17 =
  | { status: "available"; nextEligibleAt: null }
  | { status: "cooldown"; nextEligibleAt: string };

export function deepRetakeAvailabilityV17(
  lastCompletedAt: string | null,
  now = new Date(),
): DeepRetakeAvailabilityV17 {
  if (lastCompletedAt === null) return { status: "available", nextEligibleAt: null };
  const completedMs = Date.parse(lastCompletedAt);
  if (!Number.isFinite(completedMs) || !Number.isFinite(now.getTime())) {
    throw new Error("Invalid diagnostic completion timestamp");
  }
  const nextEligibleAt = new Date(completedMs + DEEP_ANALYSIS_RETAKE_WAIT_MS_V17).toISOString();
  return now.getTime() >= Date.parse(nextEligibleAt)
    ? { status: "available", nextEligibleAt: null }
    : { status: "cooldown", nextEligibleAt };
}

/** Always opt-in per deployment: legacy production stays at one deep analysis. */
export function weeklyDeepAnalysisEnabledV17(env: { flag?: string; vercelEnv?: string }): boolean {
  return env.flag === "1" && (env.vercelEnv === "preview" || env.vercelEnv === "production");
}
