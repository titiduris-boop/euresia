import { DomainIconV1 } from "@/components/design/domain-icon-v1";
import Link from "next/link";
import type { BrainDomainPresentationV1, presentBrainThemes } from "@/lib/progression/brain-presentation-v1";
import { KnowledgeSummary } from "@/components/knowledge/knowledge-summary";

export function BrainDomainOverview({ domain, themes }: {
  domain: BrainDomainPresentationV1; themes: ReturnType<typeof presentBrainThemes>;
}) {
  return <main className="mx-auto w-full max-w-4xl space-y-3 px-4 py-5 text-sm sm:px-6">
    <nav aria-label="Retour" className="flex flex-wrap gap-x-6 gap-y-2">
      <Link href="/protected/brain" className="progression-link">← Mon cerveau</Link>
      <Link href="/protected" className="progression-link">Accueil</Link>
    </nav>
    <header><DomainIconV1 slug={domain.slug} /><h1 className="break-words text-[28px] font-bold">{domain.name}</h1>
      <p className="mt-2 text-2xl font-semibold">{domain.rating.value} KR</p>
      <p className="mt-1 text-sm text-muted-foreground">{domain.rating.status}</p></header>
    <KnowledgeSummary summary={domain.knowledge} showSeen />
    <section aria-labelledby="themes-title"><h2 id="themes-title" className="mb-3 text-xl font-semibold">Thèmes rencontrés</h2>
      {themes.length === 0 ? <p className="text-sm text-muted-foreground">Tu n’as pas encore rencontré de connaissance dans ce domaine.</p>
        : <ul className="space-y-3">{themes.map((theme) => <li key={theme.slug} className="min-w-0 rounded-card border bg-card p-4">
          <h3 className="mb-3 break-words text-lg font-semibold">{theme.name}</h3>
          <KnowledgeSummary summary={theme.knowledge} showSeen />
        </li>)}</ul>}
    </section>
    <p className="text-sm text-muted-foreground">Ces compteurs décrivent les connaissances vues, sans mesurer la couverture du domaine ou du thème.</p>
    <Link href="/protected/knowledge" className="progression-link">Voir ma connaissance</Link>
  </main>;
}
