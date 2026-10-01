import Link from "next/link";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";
import { DomainEvolutionList } from "./domain-evolution-list";
import { GlobalRatingHistory } from "./global-rating-history";

export function ProgressionOverview({ progression }: { progression: PlayerProgressionV1 }) {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-7 px-5 py-8 sm:space-y-8 sm:py-12">
      <header>
        <Link href="/protected" className="inline-block rounded-sm text-sm text-muted-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">Retour à l’accueil</Link>
        <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">Ma progression</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Observe comment l’estimation de ton niveau se précise.</p>
      </header>
      <GlobalRatingHistory rating={progression.knowledgeRating} />
      <DomainEvolutionList domains={progression.domains} />
    </main>
  );
}
