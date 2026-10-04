import { ProductIcon } from "@/components/brand/product-icon";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import type { WeeklyLeagueV1 } from "@/lib/gamification/weekly-league-v1";

const zoneLabels = { promotion: "Promotion", maintien: "Maintien", relegation: "Relégation" };
const utcDate = (date: string) => new Date(date).toLocaleDateString("fr-FR", { timeZone: "UTC", day: "numeric", month: "long" });

export function WeeklyLeagueOverview({ league }: { league: WeeklyLeagueV1 }) {
  const current = league.standings.find((row) => row.isCurrentUser);
  const zonesActive = league.participants >= 10;
  return (
    <main className="league-design mx-auto w-full max-w-[1200px] space-y-4 px-4 py-5 text-sm sm:px-6">
      <Link href="/protected" className="progression-link">Retour à l&apos;accueil</Link>
      <header className="space-y-2">
        <h1 className="foundation-h1">Ligue de la semaine</h1>
        <p className="text-sm text-muted-foreground">
          Du <time dateTime={league.startsAt}>{utcDate(league.startsAt)}</time> au <time dateTime={league.endsAt}>{utcDate(league.endsAt)}</time> · lundi à lundi, 00:00 UTC
        </p>
      </header>
      <p className="text-sm leading-6 text-muted-foreground">
        Les League Points mesurent ton activité dans la compétition de la semaine. Ils ne changent pas ton Knowledge Rating.
      </p>
      {current ? (
        <div className="league-content grid items-start gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <Card className="euresia-reward-card league-hero"><CardContent className="league-hero-content grid items-center gap-5 p-5 sm:grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-1 lg:p-8">
            <ProductIcon name="trophy" sizes="(min-width: 640px) 160px, 96px" className="league-trophy size-24 sm:size-40" />
            <section aria-labelledby="league-tier-title" className="min-w-0">
            <h2 id="league-tier-title" className="euresia-eyebrow">Palier {league.tierLevel}</h2>
            <dl className="mt-4 grid grid-cols-2 gap-4">
              <div><dt className="text-sm text-muted-foreground">Tes League Points</dt><dd className="mt-2 text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">{current.leaguePoints} <span className="text-lg font-semibold">LP</span></dd></div>
              <div><dt className="text-sm text-muted-foreground">Ton classement</dt><dd className="mt-2 text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">#{current.rank} <span className="mt-1 block text-sm font-normal text-muted-foreground">sur {league.participants}</span></dd></div>
            </dl>
            </section>
          </CardContent></Card>
          <section aria-labelledby="league-ranking-title" className="space-y-3">
            <h2 id="league-ranking-title" className="text-xl font-semibold">Classement de la semaine</h2>
            {!zonesActive && <p className="text-sm leading-6 text-muted-foreground">Cette semaine, le groupe est trop petit pour appliquer promotion ou relégation.</p>}
            {zonesActive && <p className="text-sm leading-6 text-muted-foreground">Les 3 premiers montent d&apos;un palier, les 3 derniers descendent. Les paliers restent compris entre 1 et 5.</p>}
            <ol className={`league-standings space-y-2 ${league.participants >= 3 ? "league-top-three" : ""}`}>
              {league.standings.map((row) => (
                <li key={row.rank} data-rank={row.rank} aria-current={row.isCurrentUser ? "true" : undefined}
                  className={`league-ranking-row grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-3 rounded-control border p-3 ${row.isCurrentUser ? "league-current-row bg-primary/5" : "bg-card"}`}>
                  <span className="league-rank flex size-9 items-center justify-center rounded-control font-bold tabular-nums"><span className="sr-only">Rang </span>{row.rank}</span>
                  <div className="min-w-0"><p className="min-w-0 font-medium">{row.isCurrentUser ? <span className="league-you-badge euresia-status-pill text-xs">Toi</span> : <span className="break-words">{row.displayName}</span>}</p>
                    {zonesActive && <p className="mt-1 text-xs text-muted-foreground">{zoneLabels[row.zone]}</p>}
                  </div>
                  <span className="whitespace-nowrap font-semibold tabular-nums">{row.leaguePoints} LP</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      ) : (
        <section className="space-y-4 rounded-card border border-card-border bg-card p-4">
          <h2 className="text-lg font-semibold">Ta prochaine session ouvre la compétition</h2>
          <p className="leading-6">Termine une Session Express pour rejoindre ta ligue de la semaine.</p>
          <Link href="/protected" className="progression-link">Faire ma session</Link>
        </section>
      )}
      <details className="euresia-card rounded-card border border-card-border px-4 text-sm leading-6 text-muted-foreground">
        <summary className="min-h-11 cursor-pointer py-3 font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">Les points de la semaine</summary>
        <p className="pb-4">Chaque journée UTC, tes trois premières Sessions Express terminées rapportent 25, 10 puis 5 LP. Ensuite, tu peux continuer à apprendre : le plafond est de 40 LP par jour.</p>
      </details>
    </main>
  );
}
