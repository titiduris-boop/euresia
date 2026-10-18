import Link from "next/link";
import { ProductIcon } from "@/components/brand/product-icon";
import { formatHomeDelta, presentHomeRating } from "@/lib/progression/home-presentation-v1";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";

export function HomeQuickStats({ progression }: { progression: PlayerProgressionV1 }) {
  const rating = presentHomeRating(progression.knowledgeRating);
  const { playerProgress: level } = progression.xp;
  const streak = progression.streak.currentStreak;
  return <section aria-label="Mes repères de progression" className="home-quick-stats grid grid-cols-2 gap-2.5 lg:grid-cols-1">
    <Link href="/jeu/progression" className="progression-link quick-stat euresia-rating-card col-span-2 lg:col-span-1">
      <span className="text-xs font-semibold text-muted-foreground">Score de culture</span>
      <strong className="euresia-score text-3xl tabular-nums">{rating.value}</strong>
      <span className="text-xs leading-4 text-muted-foreground">{rating.status}</span>
      {rating.delta !== null && <span className="text-xs text-muted-foreground" title={formatHomeDelta(rating.delta)}>{formatHomeDelta(rating.delta)}</span>}
    </Link>
    <div className="quick-stat" aria-label={`Niveau ${level.level}, ${level.xpIntoLevel} points d'expérience sur ${level.xpNeededForLevel} pour le prochain niveau`}>
      <span className="text-xs font-semibold text-muted-foreground">Niveau XP</span>
      <strong className="text-xl tabular-nums">Niveau {level.level}</strong>
      <span className="text-xs tabular-nums text-muted-foreground">{level.xpIntoLevel} / {level.xpNeededForLevel} XP</span>
      <progress className="home-xp-progress block h-1.5 w-full" value={level.xpIntoLevel} max={level.xpNeededForLevel} aria-label={`Progression vers le niveau ${level.level + 1}`} />
    </div>
    <div className="quick-stat" aria-label={`Régularité : ${streak} ${streak===1?"jour":"jours"} de suite`}>
      <span className="text-xs font-semibold text-muted-foreground">Régularité</span>
      <span className="flex items-center gap-2"><ProductIcon name="streak" className="size-7 shrink-0" /><strong className="text-xl tabular-nums">{streak}</strong></span>
      <span className="text-xs text-muted-foreground">{streak===1?"jour de suite":"jours de suite"}</span>
    </div>
  </section>;
}
