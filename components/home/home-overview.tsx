import { ExpressSessionLauncher } from "@/components/express-session-launcher";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";
import { DomainGrid } from "./domain-grid";
import { KnowledgeAttentionCard } from "./knowledge-attention-card";
import { KnowledgeRatingCard } from "./knowledge-rating-card";
import { PlayerProgressCard } from "./player-progress-card";

export function HomeOverview({ progression, hasActiveSession = false }: { progression: PlayerProgressionV1; hasActiveSession?: boolean }) {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-7 px-5 py-8 sm:space-y-8 sm:py-12">
      <header>
        <p className="text-sm font-semibold text-muted-foreground">Culture Point G</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Fais monter ton niveau.</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Un peu de curiosité, chaque jour.</p>
      </header>
      <section aria-label="Ta session du jour"><ExpressSessionLauncher variant="home" hasActiveSession={hasActiveSession} /></section>
      <KnowledgeRatingCard rating={progression.knowledgeRating} />
      <DomainGrid domains={progression.domains} />
      <KnowledgeAttentionCard knowledge={progression.knowledge} />
      <PlayerProgressCard xp={progression.xp} streak={progression.streak} />
    </main>
  );
}
