import Link from "next/link";
import { Trophy, ArrowRight, Crown, Medal } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getYesterdayLeaderboardV13 } from "@/lib/daily-challenge/daily-challenge-leaderboard-v1-3";
import { formatLeaderboardDateV13, type YesterdayLeaderboardV13, type LeaderboardRowV13 } from "@/lib/daily-challenge/daily-challenge-leaderboard-model-v1-3";

// Legacy profiles without a claimed username never fall back to display_name or an ID.
function publicName(row: LeaderboardRowV13, premium = false) { return row.username ?? (premium ? "Explorateur" : "Joueur sans pseudonyme"); }
function tied(row: LeaderboardRowV13, rows: LeaderboardRowV13[]) {
  return rows.filter(other => other.rank === row.rank).length > 1;
}

function YesterdayPodium({ rows, premium = false }: { rows: LeaderboardRowV13[]; premium?: boolean }) {
  const finalists = rows.slice(0, 3);
  // Keep the reading order first/second/third; CSS places the leader in the middle.
  return <ol aria-label="Podium : trois meilleurs joueurs" data-count={finalists.length} data-premium={premium || undefined} className="daily-leaderboard-podium grid items-end gap-2 sm:gap-3">
    {finalists.map((row, index) => <li key={`${row.rank}-${index}`} data-rank={row.rank} data-seat={index + 1} className={`daily-leaderboard-finalist min-w-0 rounded-card border border-card-border p-2 text-center sm:p-4 ${row.isSelf ? "daily-leaderboard-self" : ""}`}>
      {premium ? <span className="home-podium-decoration mb-2 flex justify-center">{row.rank === 1 ? <Crown aria-hidden="true" className="h-6 w-6" /> : <Medal aria-hidden="true" className="h-5 w-5" />}</span> : null}
      <span className="daily-leaderboard-rank mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full border text-lg font-extrabold tabular-nums" aria-label={`Rang ${row.rank}${tied(row, rows) ? ", ex æquo" : ""}`}>{row.rank}</span>
      <p className="break-words text-sm font-bold sm:text-base">{publicName(row, premium)}</p>
      {row.isSelf ? <span className="text-xs font-semibold text-brand-link">Toi</span> : null}
      <p className="mt-2 text-xl font-extrabold tabular-nums sm:text-2xl">{row.correctAnswers}<span className="text-sm font-medium text-muted-foreground">/7</span></p>
      {premium ? <p className="mt-1 text-xs text-muted-foreground">bonnes réponses</p> : <span className="sr-only">bonnes réponses</span>}
      {tied(row, rows) ? <p className="mt-1 text-xs text-muted-foreground">Ex æquo</p> : null}
    </li>)}
  </ol>;
}

function FullLeaderboardLink() {
  return <Button asChild variant="outline" className="daily-challenge-cta w-full gap-2 sm:w-auto"><Link href="/protected/daily-challenge/leaderboard">Voir le classement complet<ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" /></Link></Button>;
}

export function YesterdayLeaderboardViewV13({ board, compact = false, embedded = false }: { board: YesterdayLeaderboardV13; compact?: boolean; embedded?: boolean }) {
  const rows = board.top;
  const Container = compact && embedded ? "section" : Card;
  return <Container className={compact && embedded ? "home-podium-content min-w-0 space-y-5" : "daily-leaderboard-card min-w-0 space-y-5 p-4 sm:p-5"} aria-label={compact ? "Podium de la veille" : "Classement d’hier"}>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="daily-leaderboard-emblem flex h-11 w-11 shrink-0 items-center justify-center rounded-control"><Trophy aria-hidden="true" className="h-6 w-6" /></span>
        <div><h2 className="text-lg font-bold sm:text-xl">Podium de la veille</h2><p className="text-sm text-muted-foreground">{formatLeaderboardDateV13(board.challengeDate)}</p></div>
      </div>
      <p className="rounded-full bg-elevated px-3 py-1 text-sm">{board.participants} participant{board.participants > 1 ? "s" : ""} classé{board.participants > 1 ? "s" : ""}</p>
    </header>
    {rows.length === 0 ? <div className="daily-leaderboard-empty rounded-card border border-card-border px-4 py-6 text-center"><Trophy aria-hidden="true" className="mx-auto mb-3 h-8 w-8 text-brand-link" /><p className="font-semibold">Le podium attend ses premiers joueurs</p><p className="mt-2 text-sm text-muted-foreground">Personne n’a terminé ce défi avant minuit.</p></div> : <YesterdayPodium rows={rows} premium={compact} />}
    {compact ? <FullLeaderboardLink /> : <>
      {rows.length > 0 ? <section aria-label="Classement détaillé" className="space-y-3">
        <h3 className="text-base font-bold">Classement détaillé · Top 10</h3>
        <table className="daily-leaderboard-table w-full table-fixed text-left text-sm">
          <caption className="sr-only">Top 10 — bonnes réponses sur 7</caption>
          <thead><tr className="text-xs text-muted-foreground"><th scope="col" className="w-14 py-3 pr-2">Rang</th><th scope="col" className="py-3">Pseudonyme</th><th scope="col" className="w-20 py-3 text-right">Résultat</th></tr></thead>
          <tbody>{rows.map((row, index) => <tr key={`${row.rank}-${index}`} className={`border-t border-card-border ${row.isSelf ? "daily-leaderboard-self" : ""}`}>
            <td className="py-3 pr-2 font-semibold tabular-nums">{row.rank}{tied(row, rows) ? <span className="sr-only">, ex æquo</span> : null}</td>
            <th scope="row" className="break-words py-3 pr-2 font-medium">{publicName(row)}{row.isSelf ? <span className="ml-2 text-xs font-semibold text-brand-link">Toi</span> : null}</th>
            <td className="py-3 text-right font-bold tabular-nums">{row.correctAnswers}/7</td>
          </tr>)}</tbody>
        </table>
      </section> : null}
      <p className="text-xs text-muted-foreground">Même nombre de bonnes réponses, même rang : les joueurs sont ex æquo. Le Top 10 affiche dix participations.</p>
      {board.personal && !board.personal.inTopTen ? <div className="daily-leaderboard-self rounded-control border border-brand-link/30 p-3"><p className="font-semibold">Ta position : {board.personal.rank}</p><p className="break-words text-sm">{publicName(board.personal)} · {board.personal.correctAnswers}/7</p></div> : !board.personal ? <p className="text-sm text-muted-foreground">Tu n’as pas de participation classée pour cette journée.</p> : null}
      <p className="text-xs text-muted-foreground">Seuls les défis terminés avant le minuit suivant, heure de Paris, sont classés.</p>
    </>}
  </Container>;
}

export async function YesterdayLeaderboardV13({ compact = false, embedded = false }: { compact?: boolean; embedded?: boolean }) {
  try { return <YesterdayLeaderboardViewV13 board={await getYesterdayLeaderboardV13()} compact={compact} embedded={embedded} />; }
  catch {
    const Container = compact && embedded ? "section" : Card;
    return <Container className={compact && embedded ? "home-podium-content space-y-3" : "daily-leaderboard-card space-y-3 p-4"} aria-label={compact ? "Podium de la veille" : "Classement d’hier"}><h2 className="font-bold">{compact ? "Podium de la veille" : "Classement d’hier"}</h2><p className="text-sm text-muted-foreground">Le classement est momentanément indisponible.</p>{compact ? <FullLeaderboardLink /> : null}</Container>;
  }
}
