import type { CSSProperties } from "react";
import { BrainVisualV2 } from "./brain-visual-v2";
import { DomainIconV1 } from "@/components/design/domain-icon-v1";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { BrainDomainPresentationV1, presentBrainThemes } from "@/lib/progression/brain-presentation-v1";
import { KnowledgeSummary } from "@/components/knowledge/knowledge-summary";

export function BrainDomainOverview({ domain, themes }: {
  domain: BrainDomainPresentationV1; themes: ReturnType<typeof presentBrainThemes>;
}) {
  return <main style={{ "--domain-color": `var(${domain.colorToken})` } as CSSProperties} className="brain-domain-page mx-auto w-full max-w-4xl space-y-5 px-4 py-5 text-sm sm:px-6">
    <nav aria-label="Retour" className="flex flex-wrap gap-x-6 gap-y-2">
      <Link href="/protected/brain" className="progression-link"><ArrowLeft aria-hidden="true" className="mr-2 size-4" />Mon cerveau</Link>
    </nav>
    <header className="euresia-domain-header"><p className="euresia-eyebrow mb-3">Par domaine</p><DomainIconV1 slug={domain.slug} /><h1 className="break-words text-[28px] font-bold">{domain.name}</h1>
      <p className="mt-2 text-2xl font-semibold">{domain.rating.value} KR</p>
      <p className="mt-1 text-sm text-muted-foreground">{domain.rating.status}</p></header>
    <section className="euresia-brain-detail grid items-center gap-5 rounded-hero border border-card-border bg-card p-5 md:grid-cols-2">
      <BrainVisualV2 activeSlug={domain.slug} sizes="(min-width: 768px) 400px, 90vw" />
      <div className="space-y-5"><h2 className="text-xl font-semibold">Ton savoir en {domain.name}</h2>
        <p className="text-sm text-muted-foreground">{domain.intensityLabel}</p>
        <KnowledgeSummary summary={domain.knowledge} showSeen />
      </div>
    </section>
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
