import { ProductIcon } from "@/components/brand/product-icon";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import type { WeeklyLeagueV1 } from "@/lib/gamification/weekly-league-v1";

import { formatLeagueRank } from "@/lib/gamification/league-presentation-v1";

const zoneLabels = { promotion: "Montée", maintien: "Maintien", relegation: "Descente" };
const utcDate = (date: string) => new Date(date).toLocaleDateString("fr-FR", { timeZone: "UTC", day: "numeric", month: "long" });

export function WeeklyLeagueOverview({ league }: { league: WeeklyLeagueV1 }) {
  const current = league.standings.find((row) => row.isCurrentUser);
  const hasPodium = league.standings.length >= 3;
  const topThree = hasPodium ? league.standings.slice(0, 3) : [];
  const remaining = hasPodium ? league.standings.slice(3) : league.standings;
  const zonesActive = league.participants >= 10;
  return (
    <main className="league-design mx-auto w-full max-w-[1200px] space-y-4 px-4 py-5 text-sm sm:px-6">
      <header className="space-y-2">
        <h1 className="foundation-h1"><ProductIcon name="trophy" className="mr-2" />Ta ligue</h1>
        <p className="text-sm text-muted-foreground">
          Du <time dateTime={league.startsAt}>{utcDate(league.startsAt)}</time> au <time dateTime={league.endsAt}>{utcDate(league.endsAt)}</time>
        </p>
      </header>
      {current ? (
        <div className="league-content grid items-start gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <Card className="euresia-reward-card league-hero"><CardContent className="league-hero-content grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3 p-4">
            <ProductIcon name="trophy" sizes="64px" className="league-trophy size-16" />
            <section aria-labelledby="league-tier-title" className="min-w-0">
            <h2 id="league-tier-title" className="euresia-eyebrow">Palier {league.tierLevel}</h2>
            <dl className="mt-2 grid grid-cols-2 gap-3">
              <div><dt className="text-sm text-muted-foreground">Points de ligue</dt><dd className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">{current.leaguePoints}</dd></div>
              <div><dt className="text-sm text-muted-foreground">Classement</dt><dd className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">{formatLeagueRank(current.rank)} <span className="text-sm font-normal text-muted-foreground">sur {league.participants}</span></dd></div>
            </dl>
            </section>
          </CardContent></Card>
          <section aria-labelledby="league-ranking-title" className="space-y-3">
            <h2 id="league-ranking-title" className="text-xl font-semibold">Classement</h2>
            {hasPodium && <ol aria-label="Podium de la semaine" className="league-podium league-top-three grid grid-cols-3 gap-2">
              {topThree.map((row) => <li key={row.rank} data-rank={row.rank} aria-current={row.isCurrentUser ? "true" : undefined} className={`league-ranking-row rounded-card border bg-card px-2 py-3 text-center ${row.isCurrentUser ? "league-current-row" : ""}`}>
                <span className="league-rank mx-auto flex size-9 items-center justify-center rounded-control font-bold"><span className="sr-only">Rang </span>{formatLeagueRank(row.rank)}</span>
                <p className="mt-2 break-words text-xs font-semibold">{row.displayName}</p>
                {row.isCurrentUser && <span className="league-you-badge euresia-status-pill text-xs">Toi</span>}
                <p className="mt-1 font-bold tabular-nums">{row.leaguePoints} pts</p>
                {zonesActive && <p className="mt-1 text-xs text-muted-foreground">{zoneLabels[row.zone]}</p>}
              </li>)}
            </ol>}
            {hasPodium && current.rank > 3 && <div data-rank={current.rank} aria-current="true" className="league-ranking-row league-current-row flex min-h-11 items-center justify-between gap-2 rounded-control border p-3"><span>Tu es {formatLeagueRank(current.rank)}<span className="ml-2 league-you-badge euresia-status-pill text-xs">Toi</span><span className="block text-xs">{current.displayName}{zonesActive && ` · ${zoneLabels[current.zone]}`}</span></span><strong>{current.leaguePoints} pts</strong></div>}
            {!zonesActive && <p className="text-sm leading-6 text-muted-foreground">Il n’y a pas encore assez de joueurs cette semaine pour activer les montées et descentes.</p>}
            {zonesActive && <p className="text-sm leading-6 text-muted-foreground">Les 3 premiers montent au palier supérieur. Les 3 derniers descendent d’un palier.<span className="block text-xs">Les paliers vont de 1 à 5.</span></p>}
            <ol start={hasPodium ? 4 : 1} className={`league-standings space-y-2 ${league.participants >= 3 ? "league-top-three" : ""}`}>
              {remaining.filter((row) => !hasPodium || !row.isCurrentUser).map((row) => (
                <li key={row.rank} data-rank={row.rank} aria-current={row.isCurrentUser ? "true" : undefined}
                  className={`league-ranking-row grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-3 rounded-control border p-3 ${row.isCurrentUser ? "league-current-row bg-primary/5" : "bg-card"}`}>
                  <span className="league-rank flex size-9 items-center justify-center rounded-control font-bold tabular-nums"><span className="sr-only">Rang </span>{formatLeagueRank(row.rank)}</span>
                  <div className="min-w-0"><p className="min-w-0 font-medium">{row.isCurrentUser ? <span><span className="break-words">{row.displayName}</span> <span className="league-you-badge euresia-status-pill text-xs">Toi</span></span> : <span className="break-words">{row.displayName}</span>}</p>
                    {zonesActive && <p className="mt-1 text-xs text-muted-foreground">{zoneLabels[row.zone]}</p>}
                  </div>
                  <span className="whitespace-nowrap font-semibold tabular-nums">{row.leaguePoints} pts</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      ) : (
        <section className="space-y-4 rounded-card border border-card-border bg-card p-4">
          <h2 className="text-lg font-semibold">Entre dans la compétition</h2>
          <p className="leading-6">Termine une Session Express pour apparaître dans le classement.</p>
          <Link href="/protected" className="progression-link">Commencer une mission</Link>
        </section>
      )}
      <details className="euresia-card rounded-card border border-card-border px-4 text-sm leading-6 text-muted-foreground">
        <summary className="min-h-11 cursor-pointer py-3 font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">Comment gagner des points ?</summary>
      <p className="text-sm leading-6 text-muted-foreground">
        Les points de ligue récompensent tes Sessions Express de la semaine. Ils n’ont aucun effet sur ton score de culture.
      </p>
        <p className="pb-2">Chaque jour, tes trois premières Sessions Express terminées rapportent 25, 10 puis 5 points, soit jusqu’à 40 points par jour.</p>
        <p className="pb-4 text-xs">Le compteur quotidien est réinitialisé à 00:00 UTC. La ligue se déroule du lundi au lundi, à 00:00 UTC.</p>
      </details>
    </main>
  );
}
