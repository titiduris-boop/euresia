import { BrainVisualV2 } from "@/components/brain/brain-visual-v2";
import { APP_NAME } from "@/lib/config/app-config";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ExpressSessionLauncher } from "@/components/express-session-launcher";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";
import { DomainGrid } from "./domain-grid";
import { KnowledgeAttentionCard } from "./knowledge-attention-card";
import { KnowledgeRatingCard } from "./knowledge-rating-card";
import { PlayerProgressCard } from "./player-progress-card";

export function HomeOverview({ progression, hasActiveSession = false }: { progression: PlayerProgressionV1; hasActiveSession?: boolean }) {
  return (
    <main className="mx-auto w-full home-overview max-w-[1240px] space-y-5 px-4 pb-5 pt-5 lg:space-y-6 lg:px-6 lg:pt-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">{APP_NAME}</p>
        <h1 className="mt-2 max-w-xl text-[30px] font-extrabold leading-[1.12] tracking-tight lg:text-[44px]">Fais monter ton niveau.</h1>
        <p className="mt-2 text-sm lg:text-base leading-snug text-muted-foreground">Un peu de curiosité, chaque jour.</p>
      </header>
      <div className="grid items-stretch gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-5">
        <section aria-label="Ta session du jour" className="min-w-0"><ExpressSessionLauncher variant="home" hasActiveSession={hasActiveSession} /></section>
        <div className="grid min-w-0 gap-3 lg:gap-4">
          <KnowledgeRatingCard rating={progression.knowledgeRating} />
          <PlayerProgressCard xp={progression.xp} streak={progression.streak} />
        </div>
      </div>
      <DomainGrid domains={progression.domains} />
      <aside className="home-brain-teaser grid items-center gap-2 rounded-card border border-card-border px-4 py-2 lg:gap-3" aria-label="Ton cerveau">
        <div className="home-brain-thumbnail w-24 shrink-0 sm:w-32"><BrainVisualV2 activeSlug={null} sizes="128px" /></div>
        <div className="min-w-0 flex-1"><p className="text-base font-bold lg:text-xl">Mon cerveau</p><p className="mt-1 text-xs leading-4 lg:text-sm text-muted-foreground">Chaque session enrichit ton savoir.</p></div>
        <Link href="/protected/brain" className="progression-link shrink-0 gap-1">Voir mon cerveau <ArrowUpRight aria-hidden="true" className="size-4" /></Link>
      </aside>
      <div>
        <KnowledgeAttentionCard knowledge={progression.knowledge} />
      </div>
    </main>
  );
}
