import Link from "next/link";
import { Trophy, ArrowRight, Crown, Medal, Clock3, Info } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getYesterdayLeaderboardV15 } from "@/lib/daily-challenge/daily-challenge-leaderboard-v1-3";
import { formatLeaderboardDateV13, type YesterdayLeaderboardV13, type LeaderboardRowV13 } from "@/lib/daily-challenge/daily-challenge-leaderboard-model-v1-3";
import {formatElapsedSecondsV15,type YesterdayTimedLeaderboardV15} from "@/lib/daily-challenge/daily-challenge-leaderboard-v1-5";

// Legacy profiles without a claimed username never fall back to display_name or an ID.
function publicName(row: LeaderboardRowV13, premium = false) { return row.username ?? (premium ? "Explorateur" : "Joueur sans pseudonyme"); }
function elapsed(row:LeaderboardRowV13):string {
  const seconds = "elapsedSeconds" in row && typeof row.elapsedSeconds === "number" ? row.elapsedSeconds : null;
  return formatElapsedSecondsV15(seconds);
}
function tied(row: LeaderboardRowV13, rows: LeaderboardRowV13[]) {
  return rows.filter(other => other.rank === row.rank).length > 1;
}

function YesterdayPodium({ rows, premium = false, showTime = false }: { rows: LeaderboardRowV13[]; premium?: boolean; showTime?:boolean }) {
  const finalists = rows.slice(0, 3);
  // Keep the reading order first/second/third; CSS places the leader in the middle.
  return <ol aria-label="Podium : trois meilleurs joueurs" data-count={finalists.length} data-premium={premium || undefined} className="daily-leaderboard-podium grid items-end gap-2 sm:gap-3">
    {finalists.map((row, index) => <li key={`${row.rank}-${index}`} data-rank={row.rank} data-seat={index + 1} className={`daily-leaderboard-finalist min-w-0 rounded-card border border-card-border p-2 text-center ${premium ? "sm:p-3" : "sm:p-4"} ${row.isSelf ? "daily-leaderboard-self" : ""}`}>
      {premium ? <span className="home-podium-decoration mb-1 flex justify-center">{row.rank === 1 ? <Crown aria-hidden="true" className="h-5 w-5" /> : <Medal aria-hidden="true" className="h-4 w-4" />}</span> : null}
      <span className={`daily-leaderboard-rank mx-auto flex items-center justify-center rounded-full border font-extrabold tabular-nums ${premium ? "mb-1.5 h-8 w-8 text-base" : "mb-3 h-10 w-10 text-lg"}`} aria-label={`Rang ${row.rank}${tied(row, rows) ? ", ex æquo" : ""}`}>{row.rank}</span>
      <p className={premium ? "truncate text-xs font-bold sm:text-sm" : "break-words text-sm font-bold sm:text-base"} title={publicName(row, premium)}>{publicName(row, premium)}</p>
      {row.isSelf ? <span className="text-xs font-semibold text-brand-link">Toi</span> : null}
      <p className={premium ? "mt-1 text-lg font-extrabold tabular-nums sm:text-xl" : "mt-2 text-xl font-extrabold tabular-nums sm:text-2xl"}>{row.correctAnswers}<span className="text-sm font-medium text-muted-foreground">/7</span></p>
      <span className="sr-only">bonnes réponses</span>
      {showTime && <p className={`inline-flex items-center justify-center gap-1 tabular-nums text-muted-foreground ${premium ? "mt-0.5 text-[11px]" : "mt-1 text-xs"}`}><Clock3 className="size-3.5" aria-hidden="true"/>{elapsed(row)}</p>}
      {tied(row, rows) ? <p className="mt-1 text-xs text-muted-foreground">Ex æquo</p> : null}
    </li>)}
  </ol>;
}

function FullLeaderboardLink() {
  return <Button asChild variant="outline" className="daily-challenge-cta mx-auto flex min-h-10 w-fit max-w-full gap-2 px-4 text-sm"><Link href="/jeu/defi-du-jour/classement">Voir le classement complet<ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" /></Link></Button>;
}

export function YesterdayLeaderboardViewV13({ board, compact = false, embedded = false }: { board: YesterdayLeaderboardV13 | YesterdayTimedLeaderboardV15; compact?: boolean; embedded?: boolean }) {
  const rows = board.top;
  const showTime="mode" in board && board.mode==="score-time";
  const Container = compact && embedded ? "section" : Card;
  return <Container className={compact && embedded ? "home-podium-content min-w-0 space-y-3" : "daily-leaderboard-card min-w-0 space-y-5 p-4 sm:p-5"} aria-label={compact ? "Podium de la veille" : "Classement d’hier"}>
    <header className={`flex flex-wrap items-start justify-between ${compact ? "gap-2" : "gap-3"}`}>
      <div className="flex min-w-0 items-center gap-3">
        <span className={`daily-leaderboard-emblem flex shrink-0 items-center justify-center rounded-control ${compact ? "h-9 w-9" : "h-11 w-11"}`}><Trophy aria-hidden="true" className={compact ? "h-5 w-5" : "h-6 w-6"} /></span>
        <div><h2 className={compact ? "text-base font-bold sm:text-lg" : "text-lg font-bold sm:text-xl"}>Podium de la veille</h2><p className="text-sm text-muted-foreground">{formatLeaderboardDateV13(board.challengeDate)}</p></div>
      </div>
      <p className={`rounded-full bg-elevated px-3 py-1 ${compact ? "text-xs" : "text-sm"}`}>{board.participants} participant{board.participants > 1 ? "s" : ""} classé{board.participants > 1 ? "s" : ""}</p>
    </header>
    {rows.length === 0 ? <div className="daily-leaderboard-empty rounded-card border border-card-border px-4 py-6 text-center"><Trophy aria-hidden="true" className="mx-auto mb-3 h-8 w-8 text-brand-link" /><p className="font-semibold">Le podium attend ses premiers joueurs</p><p className="mt-2 text-sm text-muted-foreground">Personne n’a terminé ce défi avant minuit.</p></div> : <YesterdayPodium rows={rows} premium={compact} showTime={showTime} />}
    {showTime && <details className={`rounded-control border border-card-border bg-background/60 px-3 text-xs text-muted-foreground ${compact ? "py-1.5" : "py-2"}`}>
      <summary className="flex min-h-9 cursor-pointer items-center gap-2 font-semibold"><Info className="size-4" aria-hidden="true"/> Comment sont départagés les joueurs ?</summary>
      <p className="mt-2 leading-relaxed">Le nombre de bonnes réponses passe en premier. En cas d&apos;égalité, le temps total entre le début du défi et la dernière réponse départage les joueurs. Les pauses et les délais de connexion sont inclus. À temps identique, le rang reste partagé.</p>
      <p className="mt-1 leading-relaxed">Les médailles (Or 7/7, Argent 6/7, Bronze 4 ou 5/7) sont distinctes du classement.</p>
    </details>}
    {compact ? <FullLeaderboardLink /> : <>
      {rows.length > 0 ? <section aria-label="Classement détaillé" className="space-y-3">
        <h3 className="text-base font-bold">Classement détaillé · Top 10</h3>
        <table className="daily-leaderboard-table w-full table-fixed text-left text-sm">
          <caption className="sr-only">Top 10 — bonnes réponses sur 7{showTime ? ", départage au temps total" : ""}</caption>
          <thead><tr className="text-xs text-muted-foreground"><th scope="col" className="w-14 py-3 pr-2">Rang</th><th scope="col" className="py-3">Pseudonyme</th><th scope="col" className="w-16 py-3 text-right">Résultat</th>{showTime&&<th scope="col" className="w-16 py-3 text-right sm:w-24">Durée</th>}</tr></thead>
          <tbody>{rows.map((row, index) => <tr key={`${row.rank}-${index}`} className={`border-t border-card-border ${row.isSelf ? "daily-leaderboard-self" : ""}`}>
            <td className="py-3 pr-2 font-semibold tabular-nums">{row.rank}{tied(row, rows) ? <span className="sr-only">, ex æquo</span> : null}</td>
            <th scope="row" className="break-words py-3 pr-2 font-medium">{publicName(row)}{row.isSelf ? <span className="ml-2 text-xs font-semibold text-brand-link">Toi</span> : null}</th>
            <td className="py-3 text-right font-bold tabular-nums">{row.correctAnswers}/7</td>
            {showTime&&<td className="py-3 pl-1 text-right text-xs tabular-nums text-muted-foreground">{elapsed(row)}</td>}
          </tr>)}</tbody>
        </table>
      </section> : null}
      <p className="text-xs text-muted-foreground">{showTime
        ? "Même résultat et même durée : même rang. Le Top 10 affiche dix participations."
        : "Même nombre de bonnes réponses, même rang : les joueurs sont ex æquo. Le Top 10 affiche dix participations."}</p>
      {board.personal && !board.personal.inTopTen ? <div className="daily-leaderboard-self rounded-control border border-brand-link/30 p-3"><p className="font-semibold">Ta position : {board.personal.rank}</p><p className="break-words text-sm">{publicName(board.personal)} · {board.personal.correctAnswers}/7{showTime ? " · "+elapsed(board.personal) : ""}</p></div> : !board.personal ? <p className="text-sm text-muted-foreground">Tu n’as pas de participation classée pour cette journée.</p> : null}
      <p className="text-xs text-muted-foreground">Seuls les défis terminés avant le minuit suivant, heure de Paris, sont classés.</p>
    </>}
  </Container>;
}

export async function YesterdayLeaderboardV13({ compact = false, embedded = false }: { compact?: boolean; embedded?: boolean }) {
  try { return <YesterdayLeaderboardViewV13 board={await getYesterdayLeaderboardV15()} compact={compact} embedded={embedded} />; }
  catch {
    const Container = compact && embedded ? "section" : Card;
    return <Container className={compact && embedded ? "home-podium-content space-y-3" : "daily-leaderboard-card space-y-3 p-4"} aria-label={compact ? "Podium de la veille" : "Classement d’hier"}><h2 className="font-bold">{compact ? "Podium de la veille" : "Classement d’hier"}</h2><p className="text-sm text-muted-foreground">Le classement est momentanément indisponible.</p>{compact ? <FullLeaderboardLink /> : null}</Container>;
  }
}
