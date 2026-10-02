import { Trophy } from "lucide-react";
import Link from "next/link";
import type { WeeklyLeagueV1 } from "@/lib/gamification/weekly-league-v1";

const zoneLabels = { promotion: "Promotion", maintien: "Maintien", relegation: "Relégation" };
const utcDate = (date: string) => new Date(date).toLocaleDateString("fr-FR", { timeZone: "UTC", day: "numeric", month: "long" });

export function WeeklyLeagueOverview({ league }: { league: WeeklyLeagueV1 }) {
  const current = league.standings.find((row) => row.isCurrentUser);
  const zonesActive = league.participants >= 10;
  return (
    <main className="mx-auto w-full max-w-[1000px] space-y-4 px-4 py-5 text-sm sm:px-6">
      <Link href="/protected" className="progression-link">Retour à l&apos;accueil</Link>
      <header className="space-y-2">
        <h1 className="text-[28px] font-bold tracking-tight"><Trophy aria-hidden="true" className="mr-2 inline size-6 text-brand-link" />Ligue de la semaine</h1>
        <p className="text-sm text-muted-foreground">
          Du <time dateTime={league.startsAt}>{utcDate(league.startsAt)}</time> au <time dateTime={league.endsAt}>{utcDate(league.endsAt)}</time> · lundi à lundi, 00:00 UTC
        </p>
      </header>
      <p className="text-sm leading-6 text-muted-foreground">
        Les League Points mesurent ton activité dans la compétition de la semaine. Ils ne changent pas ton Knowledge Rating.
      </p>
      {current ? (
        <>
          <section aria-labelledby="league-tier-title" className="space-y-4 rounded-card border border-card-border bg-card p-4">
            <h2 id="league-tier-title" className="text-xl font-semibold">Palier {league.tierLevel}</h2>
            <dl className="grid grid-cols-2 gap-4">
              <div><dt className="text-sm text-muted-foreground">Tes League Points</dt><dd className="mt-1 text-2xl font-bold tabular-nums">{current.leaguePoints} LP</dd></div>
              <div><dt className="text-sm text-muted-foreground">Ton classement</dt><dd className="mt-1 text-2xl font-bold tabular-nums">#{current.rank} <span className="text-sm font-normal">sur {league.participants}</span></dd></div>
            </dl>
          </section>
          <section aria-labelledby="league-ranking-title" className="space-y-3">
            <h2 id="league-ranking-title" className="text-xl font-semibold">Classement de la semaine</h2>
            {!zonesActive && <p className="text-sm leading-6 text-muted-foreground">Cette semaine, le groupe est trop petit pour appliquer promotion ou relégation.</p>}
            {zonesActive && <p className="text-sm leading-6 text-muted-foreground">Les 3 premiers montent d&apos;un palier, les 3 derniers descendent. Les paliers restent compris entre 1 et 5.</p>}
            <ol className="space-y-2">
              {league.standings.map((row) => (
                <li key={row.rank} aria-current={row.isCurrentUser ? "true" : undefined}
                  className={`league-ranking-row grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-3 rounded-control border p-3 ${row.isCurrentUser ? "league-current-row bg-primary/5" : "bg-card"}`}>
                  <span className="font-semibold tabular-nums"><span className="sr-only">Rang </span>{row.rank}</span>
                  <div className="min-w-0"><p className={row.isCurrentUser ? "font-bold" : "font-medium break-words"}>{row.isCurrentUser ? "Toi" : row.displayName}</p>
                    {zonesActive && <p className="mt-1 text-xs text-muted-foreground">{zoneLabels[row.zone]}</p>}
                  </div>
                  <span className="whitespace-nowrap font-semibold tabular-nums">{row.leaguePoints} LP</span>
                </li>
              ))}
            </ol>
          </section>
        </>
      ) : (
        <section className="space-y-4 rounded-card border border-card-border bg-card p-4">
          <h2 className="text-lg font-semibold">Ta prochaine session ouvre la compétition</h2>
          <p className="leading-6">Termine une Session Express pour rejoindre ta ligue de la semaine.</p>
          <Link href="/protected" className="progression-link">Faire ma session</Link>
        </section>
      )}
      <section aria-labelledby="league-rules-title" className="space-y-2 text-sm leading-6 text-muted-foreground">
        <h2 id="league-rules-title" className="font-semibold text-foreground">Les points de la semaine</h2>
        <p>Chaque journée UTC, tes trois premières Sessions Express terminées rapportent 25, 10 puis 5 LP. Ensuite, tu peux continuer à apprendre : le plafond est de 40 LP par jour.</p>
      </section>
    </main>
  );
}
