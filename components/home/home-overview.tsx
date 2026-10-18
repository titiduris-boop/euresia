import { EuresiaBrand } from "@/components/brand/euresia-brand";
import Link from "next/link";
import { ExpressSessionLauncher } from "@/components/express-session-launcher";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";
import { DomainGrid } from "./domain-grid";
import { KnowledgeAttentionCard } from "./knowledge-attention-card";
import { HomeQuickStats } from "./home-quick-stats";
import { DailyChallengeCardV1 } from "@/components/daily-challenge/daily-challenge-card-v1";
import { Card } from "@/components/ui/card";
import type { ReactNode } from "react";

export function HomeOverview({ progression, hasActiveSession = false, dailyChallenge = { status: "available" }, yesterdayPodium }: { progression: PlayerProgressionV1; hasActiveSession?: boolean; dailyChallenge?: { status?: string; score?: number; medal?: string | null }; yesterdayPodium?: ReactNode }) {
  return (
    <main className="mx-auto w-full home-overview max-w-[1240px] space-y-3 px-4 pb-5 pt-3 sm:space-y-4 lg:space-y-6 lg:px-6 lg:pt-6">
      <header>
        <Link href="/" aria-label="Eurésia — retourner à la page de présentation" className="inline-flex w-fit rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"><EuresiaBrand variant="wordmark" eager sizes="124px" className="home-brand w-[124px]" /></Link>
        <h1 className="mt-2 max-w-xl text-[30px] font-extrabold leading-[1.12] tracking-tight lg:text-[36px]">Une nouvelle découverte t&apos;attend.</h1>
        <p className="mt-2 hidden text-sm leading-snug text-muted-foreground sm:block lg:text-base">Apprends quelque chose de nouveau, à ton rythme.</p>
      </header>
      <div className="grid items-stretch gap-2.5 home-primary-grid sm:gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-5">
        <section aria-label="Ta session Express" className="min-w-0"><ExpressSessionLauncher variant="home" hasActiveSession={hasActiveSession} /></section>
        <HomeQuickStats progression={progression} />
      </div>
      <Card className="home-daily-challenge-premium min-w-0 overflow-hidden" role="region" aria-label="Défi du jour et podium de la veille">
        <DailyChallengeCardV1 {...dailyChallenge} embedded />
        {yesterdayPodium ? <div className="home-yesterday-podium min-w-0 border-t border-card-border p-4 sm:p-5">{yesterdayPodium}</div> : null}
      </Card>
      <DomainGrid domains={progression.domains} />
      <section aria-label="Continuer à apprendre">
        <KnowledgeAttentionCard knowledge={progression.knowledge} />
      </section>
    </main>
  );
}
