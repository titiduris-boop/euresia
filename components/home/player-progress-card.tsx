import { ProductIcon } from "@/components/brand/product-icon";
import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";

export function PlayerProgressCard({ xp, streak, showLeagueLink = true }: Pick<PlayerProgressionV1, "xp" | "streak"> & { showLeagueLink?: boolean }) {
  const progress = xp.playerProgress;
  return (
    <Card className="euresia-reward-card player-progress-card">
      <CardHeader className="p-4 pb-1 lg:p-5 lg:pb-3"><h2 className="text-xs font-semibold text-muted-foreground">Ta régularité fait la différence</h2></CardHeader>
      <CardContent className="p-4 pt-0 lg:p-5 lg:pt-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="player-level text-2xl font-extrabold">Niveau {progress.level}</p>
            <p className="mt-1 text-[13px] text-muted-foreground">{xp.totalXp.toLocaleString("fr-FR")} XP gagnés</p>
          </div>
          <div>
            <p className="text-[15px] font-semibold"><ProductIcon name="streak" className="mr-1 size-8" />{streak.currentStreak} {streak.currentStreak === 1 ? "jour" : "jours"} de suite</p>
            {streak.lastActiveDate && (
              <p className="mt-1 text-xs text-muted-foreground">Dernière activité : <time dateTime={streak.lastActiveDate}>{new Date(`${streak.lastActiveDate}T12:00:00Z`).toLocaleDateString("fr-FR", { timeZone: "UTC" })}</time></p>
            )}
          </div>
        </div>
        <progress className="home-xp-progress mt-2 lg:mt-3 block h-1.5 w-full" value={progress.xpIntoLevel} max={progress.xpNeededForLevel}
          aria-label={`Progression vers le niveau ${progress.level + 1}`} />
        <p className="player-xp-label mt-1 lg:mt-2 text-xs text-muted-foreground">
          {progress.xpIntoLevel} / {progress.xpNeededForLevel} XP vers le niveau {progress.level + 1}
        </p>
        <details className="app-disclosure"><summary className="min-h-11 cursor-pointer py-3 text-xs text-muted-foreground">À propos des XP</summary><p className="pb-3 text-xs leading-5 text-muted-foreground">Une même mission rapporte des XP si au moins 24 h se sont écoulées depuis sa dernière fin. Tu peux la rejouer pour consolider tes connaissances.</p></details>
        {showLeagueLink && <Link href="/jeu/ligue" className="progression-link lg:mt-1">Voir ma ligue</Link>}
      </CardContent>
    </Card>
  );
}
