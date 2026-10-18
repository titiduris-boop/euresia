import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Zap, BookOpen, Flame, Mountain, Swords, Crown, CalendarDays, BadgeCheck, Target } from "lucide-react";
import { PROFILE_BADGE_CATEGORIES_V14, type ProfileBadgeIconV14 } from "@/lib/profile/badges-v14";
import { PlayerProgressCard } from "@/components/home/player-progress-card";
import { GlobalRatingHistory } from "@/components/progression/global-rating-history";
import { DomainEvolutionList } from "@/components/progression/domain-evolution-list";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";
import type { ReactNode } from 'react';
import type { ProfileOverviewV1 } from "@/lib/profile/profile-presentation-v1";

function Metric({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return <div className="min-w-0 rounded-card border border-card-border bg-background/60 p-3 sm:p-4">
    <p className="text-2xl font-bold tabular-nums sm:text-3xl">{value}</p><p className="mt-1 text-xs text-muted-foreground sm:text-sm">{label}</p>
    {detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}
  </div>;
}

const BADGE_GLYPHS_V14={
  zap:Zap,book:BookOpen,flame:Flame,mountain:Mountain,swords:Swords,crown:Crown,
  calendar:CalendarDays,check:BadgeCheck,target:Target,
} satisfies Record<ProfileBadgeIconV14,typeof Zap>;
const BADGE_COLOR_V14={
  sessions:"from-violet-500/30 via-indigo-500/15 to-transparent text-violet-300 border-violet-400/35",
  knowledge:"from-sky-500/30 via-cyan-500/15 to-transparent text-cyan-300 border-sky-400/35",
  streak:"from-amber-500/30 via-rose-500/15 to-transparent text-amber-300 border-amber-400/35",
  level:"from-fuchsia-500/30 via-violet-500/15 to-transparent text-fuchsia-300 border-fuchsia-400/35",
  duels:"from-rose-500/30 via-purple-500/15 to-transparent text-rose-300 border-rose-400/35",
  daily:"from-emerald-500/30 via-teal-500/15 to-transparent text-emerald-300 border-emerald-400/35",
} as const;
function BadgeCard({ badge }: { badge: ProfileOverviewV1["badges"][number] }) {
  return <article data-badge-key={badge.key} data-unlocked={badge.unlocked} className={`flex min-w-0 flex-col rounded-card border p-3 sm:p-4 ${badge.unlocked ? "border-brand-link/50 bg-card shadow-sm" : "border-card-border bg-card"}`}>
    <div className="mx-auto flex aspect-square w-full max-w-32 items-center justify-center">
      {badge.asset
        ? <Image src={badge.asset} alt="" width={128} height={128}
            className={`size-full object-contain ${badge.unlocked ? "" : "grayscale saturate-0 opacity-35 brightness-75"}`} />
        : <div data-badge-category={badge.category} className={`flex size-28 max-w-full flex-col items-center justify-center gap-1 rounded-full border bg-gradient-to-br shadow-inner ${BADGE_COLOR_V14[badge.category]} ${badge.unlocked ? "ring-2 ring-brand-link/30 shadow-glow-brand" : "grayscale opacity-45"}`}>
            {badge.icon ? (()=>{const Glyph=BADGE_GLYPHS_V14[badge.icon];return <Glyph aria-hidden="true" className="size-11" strokeWidth={1.7}/>;})() : null}
            <span className="text-xs font-extrabold tabular-nums">{badge.target}</span>
          </div>}
    </div>
    <div className="mt-2 flex min-h-12 items-start justify-between gap-1">
      <h3 className="text-sm font-semibold leading-snug">{badge.title}</h3>
      <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${badge.unlocked ? "bg-brand-link/10 text-brand-link" : "bg-muted text-muted-foreground"}`}>{badge.unlocked ? "Débloqué" : "Verrouillé"}</span>
    </div>
    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{badge.description}</p>
    {!badge.unlocked && <div className="mt-auto pt-3">
      <p className="mb-2 text-[11px] leading-snug text-muted-foreground">{badge.progressLabel}</p>
      <div role="progressbar" aria-label={`Progression : ${badge.title}`} aria-valuemin={0} aria-valuemax={badge.target} aria-valuenow={badge.value} className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-brand-link" style={{ width: `${badge.progress * 100}%` }} />
      </div>
    </div>}
  </article>;
}

export function ProfileOverviewV1({ profile, progression, analysis }: {
  profile: ProfileOverviewV1;
  progression?: PlayerProgressionV1;
  analysis?: ReactNode;
}) {
  const { primaryStats, xpProgress, secondaryStats } = profile;
  const xp = new Intl.NumberFormat("fr-FR");
  const cultureScore = primaryStats.cultureScore === null ? "—"
    : new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(primaryStats.cultureScore);
  const unlocked = profile.badges.filter(badge => badge.unlocked).length;
  const categories=PROFILE_BADGE_CATEGORIES_V14.map(category=>({
    ...category,badges:profile.badges.filter(badge=>badge.category===category.key),
  })).filter(category=>category.badges.length>0);
  const challengeAverage = secondaryStats.dailyAverageScore === null ? "—"
    : new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(secondaryStats.dailyAverageScore);

  return <main className="profile-dashboard-v12 mx-auto w-full max-w-[1200px] space-y-6 px-4 pb-8 pt-7 sm:px-6 sm:pt-10 lg:px-8">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-link">Ton espace personnel</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Mon profil</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Toute ta progression, ton score de culture et tes badges au même endroit.
        </p>
      </div>
      <div className="max-w-full rounded-full border border-card-border bg-card px-4 py-2 text-sm font-semibold break-all" aria-label="Pseudo du joueur">
        {profile.identity.username ?? "Profil"}
      </div>
    </header>

    {progression ? (
      <section aria-label="Mon niveau et mon score de culture" className="grid items-stretch gap-3 lg:grid-cols-2">
        <div className="progression-player-hero min-w-0">
          <PlayerProgressCard xp={progression.xp} streak={progression.streak} showLeagueLink={false} />
        </div>
        <div className="min-w-0"><GlobalRatingHistory rating={progression.knowledgeRating} /></div>
      </section>
    ) : (
      // Compatibility mode for existing Profile consumers/tests. Live Profile
      // always receives the request-cached canonical Progression snapshot.
      <section aria-label="Résumé du profil" className="rounded-card border border-card-border bg-card p-4 shadow-sm sm:p-6">
        <h2 className="text-xl font-bold">Niveau {primaryStats.level}</h2>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <Metric label="Score de culture" value={cultureScore} />
          <Metric label="Niveau" value={String(primaryStats.level)} />
          <Metric label="Série actuelle" value={`${primaryStats.currentStreak} j`} />
        </div>
        <div className="mt-4">
          <div className="mb-2 flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
            <span>Progression XP</span><span>{xp.format(xpProgress.totalXp)} / {xp.format(xpProgress.nextLevelXp)} XP</span>
          </div>
          <div role="progressbar" aria-label="Progression XP vers le niveau suivant"
            aria-valuemin={xpProgress.currentLevelXp} aria-valuemax={xpProgress.nextLevelXp}
            aria-valuenow={xpProgress.totalXp} className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-brand-link" style={{ width: `${xpProgress.progress * 100}%` }} />
          </div>
        </div>
      </section>
    )}

    {analysis}

    {progression && <details className="app-disclosure rounded-card border border-card-border bg-card px-4 sm:px-5">
      <summary className="min-h-12 cursor-pointer py-4 text-lg font-semibold">Progression dans les 7 domaines</summary>
      <div className="pb-5"><DomainEvolutionList domains={progression.domains} compact /></div>
    </details>}

    <section aria-labelledby="profile-stats-title">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <h2 id="profile-stats-title" className="text-lg font-semibold">Mes statistiques</h2>
        <span className="text-xs text-muted-foreground">Mes activités et mes apprentissages</span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
        <Metric label="Sessions Express" value={String(secondaryStats.expressSessions)} />
        <Metric label="Connaissances découvertes" value={String(secondaryStats.known)} />
        <Metric label="Connaissances maîtrisées" value={progression ? String(progression.knowledge.masteredCount) : "—"}
          detail={progression ? "Selon le suivi des révisions" : "Statistique indisponible"} />
        <Metric label="Score moyen du défi" value={challengeAverage}
          detail={secondaryStats.dailyChallengeSample > 0 ? `${secondaryStats.dailyChallengeSample} dernier${secondaryStats.dailyChallengeSample === 1 ? "" : "s"} défi${secondaryStats.dailyChallengeSample === 1 ? "" : "s"} · points` : "Aucun défi terminé récemment"} />
        <Metric label="Amis" value={secondaryStats.friends === null ? "—" : String(secondaryStats.friends)} />
        <Metric label="Duels terminés" value={String(secondaryStats.completedDuels)} />
        <Metric label="Victoires en duel" value={String(secondaryStats.wonDuels)} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link className="progression-link min-h-11 rounded-control border border-card-border px-4" href="/jeu/amis">
          Voir mes amis <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
        <Link className="progression-link min-h-11 rounded-control border border-card-border px-4" href="/jeu/duels">
          Lancer un duel <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>

    <section aria-labelledby="profile-badges-title" id="mes-badges" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 id="profile-badges-title" className="text-lg font-semibold">Mes badges</h2>
          <p className="mt-1 text-xs text-muted-foreground">Débloqués ou à conquérir : tous tes objectifs restent visibles.</p>
        </div>
        <p className="text-sm font-medium text-muted-foreground tabular-nums">{unlocked} / {profile.badges.length} débloqués</p>
      </div>
      {profile.badges.length>10 && <nav aria-label="Catégories de badges" className="flex flex-wrap gap-2">
        {categories.map(category=><a key={category.key} href={`#badges-${category.key}`}
          className="inline-flex min-h-11 items-center rounded-full border border-card-border bg-card px-3 text-xs font-semibold text-muted-foreground hover:border-brand-link hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
          {category.label} <span className="ml-1 tabular-nums">({category.badges.filter(b=>b.unlocked).length}/{category.badges.length})</span>
        </a>)}
      </nav>}
      {categories.map(category=><section key={category.key} id={`badges-${category.key}`} aria-label={category.label} className="space-y-3 scroll-mt-24">
        {profile.badges.length>10 && <div>
          <h3 className="font-semibold">{category.label}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{category.description}</p>
        </div>}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-5">
          {category.badges.map(badge=><BadgeCard key={badge.key} badge={badge}/>)}
        </div>
      </section>)}
      <p className="text-xs leading-relaxed text-muted-foreground">
        Les 10 badges historiques et leurs seuils restent inchangés. Les nouveaux badges utilisent des résultats vérifiés : ils n&apos;attribuent ni XP, ni nouveau score de culture.
      </p>
    </section>
  </main>;
}
