import { ProductIcon } from "@/components/brand/product-icon";
import { PlayerProgressCard } from "@/components/home/player-progress-card";
import Link from "next/link";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";
import { DomainEvolutionList } from "./domain-evolution-list";
import { GlobalRatingHistory } from "./global-rating-history";

export function ProgressionOverview({ progression }: { progression: PlayerProgressionV1 }) {
  return (
    <main className="progression-design mx-auto w-full max-w-[1200px] space-y-4 px-4 py-5 text-sm sm:px-6">
      <header>
        <Link href="/protected" className="progression-link text-muted-foreground">Retour à l’accueil</Link>
        <h1 className="mt-2 foundation-h1"><ProductIcon name="progress" className="mr-2" />Ma progression</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Observe comment l’estimation de ton niveau se précise.</p>
      </header>
      <section className="progression-player-hero" aria-label="Niveau joueur et régularité"><PlayerProgressCard xp={progression.xp} streak={progression.streak} /></section>
      <GlobalRatingHistory rating={progression.knowledgeRating} />
      <DomainEvolutionList domains={progression.domains} />
    </main>
  );
}
