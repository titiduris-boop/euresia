import { ProductIcon } from "@/components/brand/product-icon";
import { PlayerProgressCard } from "@/components/home/player-progress-card";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";
import { DomainEvolutionList } from "./domain-evolution-list";
import { GlobalRatingHistory } from "./global-rating-history";

export function ProgressionOverview({ progression }: { progression: PlayerProgressionV1 }) {
  return (
    <main className="progression-design mx-auto w-full max-w-[1200px] space-y-4 px-4 py-5 text-sm sm:px-6">
      <header>
        <h1 className="mt-2 foundation-h1"><ProductIcon name="progress" className="mr-2" />Ma progression</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Suis ton niveau, ton score de culture et tes progrès dans chaque domaine.</p>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <section className="progression-player-hero" aria-label="Niveau joueur et régularité"><PlayerProgressCard xp={progression.xp} streak={progression.streak} /></section>
      <GlobalRatingHistory rating={progression.knowledgeRating} />
      </div>
      <details className="app-disclosure rounded-card border border-card-border bg-card px-4"><summary className="min-h-11 cursor-pointer py-3 font-semibold">Progression par domaine</summary><div className="pb-4"><DomainEvolutionList domains={progression.domains} /></div></details>
    </main>
  );
}
