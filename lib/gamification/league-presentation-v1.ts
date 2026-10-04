/** French ordinal for display; the stored rank stays numeric. */
export function formatLeagueRank(rank: number) {
  return `${rank}${rank === 1 ? "er" : "e"}`;
}
