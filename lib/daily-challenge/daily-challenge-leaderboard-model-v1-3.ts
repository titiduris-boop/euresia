export type LeaderboardRowV13 = { rank: number; username: string | null; correctAnswers: number; isSelf: boolean };
export type YesterdayLeaderboardV13 = {
  challengeDate: string; participants: number; top: LeaderboardRowV13[];
  personal: (LeaderboardRowV13 & { inTopTen: boolean }) | null;
};
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid leaderboard");
  return value as Record<string, unknown>;
}
function row(value: unknown): LeaderboardRowV13 {
  const r = object(value);
  if (!Number.isInteger(r.rank) || Number(r.rank) < 1 || !Number.isInteger(r.correctAnswers)
    || Number(r.correctAnswers) < 0 || Number(r.correctAnswers) > 7 || typeof r.isSelf !== "boolean"
    || (r.username !== null && (typeof r.username !== "string" || !/^[A-Za-z0-9_]{3,20}$/.test(r.username)))) throw new Error("Invalid leaderboard row");
  // Public allowlist: never serialize raw RPC data or actor identifiers.
  return { rank: Number(r.rank), username: r.username as string | null, correctAnswers: Number(r.correctAnswers), isSelf: r.isSelf };
}
export function projectYesterdayLeaderboardV13(value: unknown, expectedDate: string): YesterdayLeaderboardV13 {
  const data = object(value);
  if (data.challengeDate !== expectedDate || !Number.isInteger(data.participants) || Number(data.participants) < 0
    || !Array.isArray(data.top) || data.top.length > 10) throw new Error("Invalid leaderboard");
  let personal: YesterdayLeaderboardV13["personal"] = null;
  if (data.personal !== null) {
    const p = object(data.personal);
    if (typeof p.inTopTen !== "boolean" || p.isSelf !== true) throw new Error("Invalid personal rank");
    personal = { ...row(p), inTopTen: p.inTopTen };
  }
  return { challengeDate: expectedDate, participants: Number(data.participants), top: data.top.map(row), personal };
}
export function previousChallengeDateV13(date: string) {
  const previous = new Date(`${date}T00:00:00Z`);
  previous.setUTCDate(previous.getUTCDate() - 1);
  return previous.toISOString().slice(0, 10);
}
export function formatLeaderboardDateV13(date: string) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${date}T12:00:00Z`));
}
