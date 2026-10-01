import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";

export function PlayerProgressCard({ xp, streak }: Pick<PlayerProgressionV1, "xp" | "streak">) {
  const progress = xp.playerProgress;
  return (
    <Card className="shadow-none">
      <CardHeader><h2 className="text-base font-semibold">Ta régularité fait la différence</h2></CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xl font-semibold">Niveau {progress.level}</p>
            <p className="mt-1 text-sm text-muted-foreground">{xp.totalXp.toLocaleString("fr-FR")} XP au total</p>
          </div>
          <div>
            <p className="font-semibold">🔥 {streak.currentStreak} {streak.currentStreak === 1 ? "jour" : "jours"} de suite</p>
            {streak.lastActiveDate && (
              <p className="mt-1 text-xs text-muted-foreground">Dernière activité : <time dateTime={streak.lastActiveDate}>{new Date(`${streak.lastActiveDate}T12:00:00Z`).toLocaleDateString("fr-FR", { timeZone: "UTC" })}</time></p>
            )}
          </div>
        </div>
        <progress className="home-xp-progress mt-5 block h-2 w-full" value={progress.xpIntoLevel} max={progress.xpNeededForLevel}
          aria-label={`Progression vers le niveau ${progress.level + 1}`} />
        <p className="mt-2 text-xs text-muted-foreground">
          {progress.xpIntoLevel} / {progress.xpNeededForLevel} XP vers le niveau {progress.level + 1}
        </p>
        <Link href="/protected/league" className="progression-link mt-3">Voir ma ligue</Link>
      </CardContent>
    </Card>
  );
}
