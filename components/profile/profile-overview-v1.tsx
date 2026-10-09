import Image from "next/image";
import type { ReactNode } from 'react';
import type { ProfileOverviewV1 } from "@/lib/profile/profile-presentation-v1";

function Metric({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return <div className="min-w-0 rounded-card border border-card-border bg-background/60 p-3 sm:p-4">
    <p className="text-2xl font-bold tabular-nums sm:text-3xl">{value}</p><p className="mt-1 text-xs text-muted-foreground sm:text-sm">{label}</p>
    {detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}
  </div>;
}

function BadgeCard({ badge }: { badge: ProfileOverviewV1["badges"][number] }) {
  return <article data-badge-key={badge.key} data-unlocked={badge.unlocked} className={`flex min-w-0 flex-col rounded-card border p-3 sm:p-4 ${badge.unlocked ? "border-brand-link/50 bg-card shadow-sm" : "border-card-border bg-card"}`}>
    <div className="mx-auto flex aspect-square w-full max-w-32 items-center justify-center">
      <Image src={badge.asset} alt="" width={128} height={128} className={`size-full object-contain ${badge.unlocked ? "" : "grayscale saturate-0 opacity-35 brightness-75"}`} />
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

export function ProfileOverviewV1({ profile, analysis }: { profile: ProfileOverviewV1; analysis?: ReactNode }) {
  const { primaryStats, xpProgress, secondaryStats } = profile;
  const cultureScore = primaryStats.cultureScore === null ? "—" : new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(primaryStats.cultureScore);
  const xp = new Intl.NumberFormat("fr-FR");
  const unlocked = profile.badges.filter(badge => badge.unlocked).length;
  return <main className="mx-auto w-full max-w-6xl px-4 pb-8 pt-7 sm:px-6 sm:pt-10 lg:px-8">
    <header className="mb-6 max-w-3xl"><h1 className="text-3xl font-bold tracking-tight">Mon profil</h1><p className="mt-2 text-sm text-muted-foreground sm:text-base">Retrouve ta progression, tes statistiques et les badges que tu as débloqués.</p></header>
    <section aria-label="Résumé du profil" className="rounded-card border border-card-border bg-card p-4 shadow-sm sm:p-6">
      <p className="break-words text-xl font-bold sm:text-2xl">{profile.identity.username ?? "Profil"}</p>
      <p className="mt-1 text-sm text-muted-foreground">Niveau {primaryStats.level}</p>
      <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
        <Metric label="Score de culture" value={cultureScore} detail={primaryStats.cultureScore === null ? "Pas encore estimé" : "sur 1 000"} />
        <Metric label="Niveau" value={String(primaryStats.level)} />
        <Metric label="Série actuelle" value={`${primaryStats.currentStreak} j`} />
      </div>
      <div className="mt-5">
        <div className="mb-2 flex flex-wrap justify-between gap-1 text-xs text-muted-foreground"><span>Progression XP</span><span>{xp.format(xpProgress.totalXp)} / {xp.format(xpProgress.nextLevelXp)} XP</span></div>
        <div role="progressbar" aria-label="Progression XP vers le niveau suivant" aria-valuemin={xpProgress.currentLevelXp} aria-valuemax={xpProgress.nextLevelXp} aria-valuenow={xpProgress.totalXp} className="h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-brand-link transition-[width] motion-reduce:transition-none" style={{ width: `${xpProgress.progress * 100}%` }} />
        </div>
      </div>
    </section>
    {analysis}
    <section aria-labelledby="profile-stats-title" className="mt-7">
      <h2 id="profile-stats-title" className="mb-3 text-lg font-semibold">Statistiques</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <Metric label="Connaissances découvertes" value={String(secondaryStats.known)} />
        <Metric label="Classement Ligue" value={secondaryStats.leagueRank === undefined ? "Indisponible" : secondaryStats.leagueRank === null ? "Non classé" : `#${secondaryStats.leagueRank}`} />
        <Metric label="Amis" value={secondaryStats.friends === null ? "—" : String(secondaryStats.friends)} />
        <Metric label="Duels terminés" value={String(secondaryStats.completedDuels)} />
        <Metric label="Victoires en Duel" value={String(secondaryStats.wonDuels)} />
      </div>
    </section>
    <section aria-labelledby="profile-badges-title" className="mt-8">
      <div className="mb-3 flex items-end justify-between gap-3"><h2 id="profile-badges-title" className="text-lg font-semibold">Badges</h2><p className="text-sm font-medium text-muted-foreground">{unlocked} / 10 débloqués</p></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-5">{profile.badges.map(badge => <BadgeCard key={badge.key} badge={badge} />)}</div>
    </section>
  </main>;
}
