/** Rolling cooldown from the previous completion, including unrewarded runs.
 * Use the stored completion timestamp, never the time of a retry.
 * The database RPC applies this rule atomically and preserves existing events.
 */
export const MISSION_XP_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export function isMissionCompletionXpEligibleV1({
  completedAt,
  previousCompletedAt,
  alreadyAwarded = false,
}: {
  completedAt: string;
  previousCompletedAt: string | null;
  alreadyAwarded?: boolean;
}) {
  if (alreadyAwarded) return true;
  const current = Date.parse(completedAt);
  const previous = previousCompletedAt === null ? null : Date.parse(previousCompletedAt);
  if (!Number.isFinite(current) || (previous !== null && !Number.isFinite(previous))) {
    throw new Error("Invalid mission completion timestamp");
  }
  return previous === null || current - previous >= MISSION_XP_COOLDOWN_MS;
}
