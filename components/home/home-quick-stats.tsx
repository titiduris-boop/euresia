import Link from "next/link";
import { ProductIcon } from "@/components/brand/product-icon";
import { formatHomeDelta, presentHomeRating } from "@/lib/progression/home-presentation-v1";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";

export function HomeQuickStats({ progression }: { progression: PlayerProgressionV1 }) {
  const rating = presentHomeRating(progression.knowledgeRating);
  const { playerProgress: level } = progression.xp;
  const streak = progression.streak.currentStreak;
  return <section aria-label="Progression rapide" className="home-quick-stats grid grid-cols-3 gap-2 lg:grid-cols-1">
    <Link href="/jeu/progression" className="progression-link quick-stat euresia-rating-card">
      <span className="text-xs text-muted-foreground">{rating.status.startsWith("V4")?"Score de culture V4":"Score de culture"}</span>
      <strong className="euresia-score text-2xl tabular-nums">{rating.value}</strong>
      <span className="hidden text-[11px] leading-4 text-muted-foreground lg:inline">{rating.status}</span>
      {rating.delta !== null && <span className="text-[11px] leading-4 text-muted-foreground" title={formatHomeDelta(rating.delta)}>{formatHomeDelta(rating.delta)}</span>}
    </Link>
    <div className="quick-stat euresia-reward-card" aria-label={`${progression.xp.totalXp.toLocaleString("fr-FR")} XP gagnés`}>
      <strong className="text-sm">Niveau {level.level}</strong>
      <span className="text-xs tabular-nums">{level.xpIntoLevel} / {level.xpNeededForLevel} XP</span>
      <progress className="home-xp-progress block h-1.5 w-full" value={level.xpIntoLevel} max={level.xpNeededForLevel} aria-label={`Progression vers le niveau ${level.level + 1}`} />
    </div>
    <Link href="/jeu/ligue" className="progression-link quick-stat" aria-label={`${streak} ${streak === 1 ? "jour" : "jours"} de suite · Voir ma ligue`}>
      <span className="flex items-center gap-1"><ProductIcon name="streak" className="size-7" /><strong className="text-sm">{streak} {streak === 1 ? "jour" : "jours"}</strong></span>
      <span className="hidden text-[11px] text-muted-foreground lg:inline">de suite</span>
      <span className="hidden text-xs text-brand-link lg:inline">Voir ma ligue →</span>
    </Link>
  </section>;
}
