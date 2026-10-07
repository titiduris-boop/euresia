import { getCurrentPublicIdentityV1 } from "@/lib/auth/public-identity-v1";
import { getPlayerProgressionV1 } from "@/lib/progression/player-progression-v1";
import { getWeeklyLeagueV1 } from "@/lib/gamification/weekly-league-v1";
import { formatLeagueRank } from "@/lib/gamification/league-presentation-v1";
import Link from "next/link";

export function SidebarPlayerSummaryViewV1({ username, level, rank }: {
  username: string | null; level: number; rank: number | null | undefined;
}) {
  return <Link href="/protected/profile" aria-label={`Mon profil : ${username ?? "Profil"}, niveau ${level}`} className="sidebar-player-summary block rounded-card border border-card-border bg-card p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
    <p className="break-words text-sm font-semibold leading-snug">{username ?? "Profil"}</p>
    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Niveau {level}{rank !== undefined && <> · {rank === null ? "Non classé" : `${formatLeagueRank(rank)} en ligue`}</>}</p>
  </Link>;
}

export function SidebarPlayerSummarySkeletonV1() {
  return <div aria-label="Chargement du profil" aria-busy="true" className="rounded-card border border-card-border bg-card p-3">
    <div aria-hidden="true" className="space-y-2"><div className="h-4 w-28 rounded-control bg-muted" /><div className="h-3 w-36 rounded-control bg-muted" /></div>
  </div>;
}

export async function SidebarPlayerSummaryV1() {
  const [identity, progression, league] = await Promise.allSettled([
    getCurrentPublicIdentityV1(), getPlayerProgressionV1(), getWeeklyLeagueV1(),
  ]);
  if (identity.status === "rejected" || !identity.value || progression.status === "rejected") return null;
  return <SidebarPlayerSummaryViewV1 username={identity.value.username ?? null}
    level={progression.value.xp.playerProgress.level}
    // Undefined means unavailable; null means a successful read found no current player.
    rank={league.status === "fulfilled" ? league.value.standings.find(row => row.isCurrentUser)?.rank ?? null : undefined} />;
}
