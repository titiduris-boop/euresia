import Link from "next/link";
import { Card } from "@/components/ui/card";
import { getYesterdayLeaderboardV13 } from "@/lib/daily-challenge/daily-challenge-leaderboard-v1-3";
import { formatLeaderboardDateV13, type YesterdayLeaderboardV13 } from "@/lib/daily-challenge/daily-challenge-leaderboard-model-v1-3";

export function YesterdayLeaderboardViewV13({ board, compact = false }: { board: YesterdayLeaderboardV13; compact?: boolean }) {
  const rows = board.top.slice(0, compact ? 3 : 10);
  return <Card className="min-w-0 space-y-3 p-4">
    <header className="flex flex-wrap items-start justify-between gap-2">
      <div><h2 className="text-lg font-bold">{compact ? "Podium d’hier" : "Classement d’hier"}</h2><p className="text-sm text-muted-foreground">{formatLeaderboardDateV13(board.challengeDate)}</p></div>
      <p className="text-sm">{board.participants} participant{board.participants > 1 ? "s" : ""} classé{board.participants > 1 ? "s" : ""}</p>
    </header>
    {rows.length === 0 ? <p className="text-sm text-muted-foreground">Personne n’a terminé ce défi avant minuit.</p> : <table className="w-full text-left text-sm">
      <caption className="sr-only">{compact ? "Trois meilleurs joueurs" : "Top 10"} — bonnes réponses sur 7</caption>
      <thead><tr className="text-xs text-muted-foreground"><th scope="col" className="py-2 pr-3">Rang</th><th scope="col" className="py-2">Pseudonyme</th><th scope="col" className="py-2 text-right">Résultat</th></tr></thead>
      <tbody>{rows.map((row, index) => <tr key={`${row.rank}-${index}`} className={`border-t border-card-border ${row.isSelf ? "bg-accent" : ""}`}>
        <td className="py-2 pr-3 tabular-nums">{row.rank}{rows.some((other, i) => i !== index && other.rank === row.rank) ? <span className="sr-only">, ex æquo</span> : null}</td>
        <th scope="row" className="max-w-[12rem] break-words py-2 font-medium">{row.username ?? "Joueur masqué"}{row.isSelf ? <span className="ml-2 text-xs text-brand-link">Toi</span> : null}</th>
        <td className="py-2 text-right font-bold tabular-nums">{row.correctAnswers}/7</td>
      </tr>)}</tbody>
    </table>}
    {compact ? <Link className="progression-link inline-flex min-h-11 items-center" href="/protected/daily-challenge/leaderboard">Voir le classement</Link> : <>
      <p className="text-xs text-muted-foreground">Même nombre de bonnes réponses, même rang : les joueurs sont ex æquo. Le Top 10 affiche dix participations.</p>
      {board.personal && !board.personal.inTopTen ? <div className="rounded-control border border-brand-link/30 bg-accent p-3"><p className="font-semibold">Ta position : {board.personal.rank}</p><p className="text-sm">{board.personal.username ?? "Joueur masqué"} · {board.personal.correctAnswers}/7</p></div> : !board.personal ? <p className="text-sm text-muted-foreground">Tu n’as pas de participation classée pour cette journée.</p> : null}
      <p className="text-xs text-muted-foreground">Seuls les défis terminés avant le minuit suivant, heure de Paris, sont classés.</p>
    </>}
  </Card>;
}

export async function YesterdayLeaderboardV13({ compact = false }: { compact?: boolean }) {
  try { return <YesterdayLeaderboardViewV13 board={await getYesterdayLeaderboardV13()} compact={compact} />; }
  catch { return <Card className="space-y-2 p-4"><h2 className="font-bold">{compact ? "Podium d’hier" : "Classement d’hier"}</h2><p className="text-sm text-muted-foreground">Le classement est momentanément indisponible.</p>{compact ? <Link className="progression-link inline-flex min-h-11 items-center" href="/protected/daily-challenge/leaderboard">Voir le classement</Link> : null}</Card>; }
}
