import type { CSSProperties } from "react";
import { ProductIcon } from "@/components/brand/product-icon";
import { DomainIconV1, DOMAIN_ICONS_V1 } from "@/components/design/domain-icon-v1";
import Link from "next/link";
import type { PlayerKnowledgeV1 } from "@/lib/progression/player-knowledge-model-v1";
import { filterKnowledge, KNOWLEDGE_FILTERS, knowledgeTrainingPath, type KnowledgeFilter } from "@/lib/progression/knowledge-presentation-v1";
import { formatRatingDate } from "@/lib/progression/rating-history-presentation-v1";
import { KnowledgeSummary } from "./knowledge-summary";

export function KnowledgeOverview({ knowledge, filter }: { knowledge: PlayerKnowledgeV1; filter: KnowledgeFilter }) {
  const nodes = filterKnowledge(knowledge.nodes, filter);
  return <main className="knowledge-design mx-auto w-full max-w-[1200px] space-y-4 px-4 py-5 text-sm sm:px-6">
    <Link href="/protected" className="progression-link">← Retour à l’accueil</Link>
    <header><h1 className="foundation-h1"><ProductIcon name="explore" className="mr-2" />Ma connaissance</h1><p className="mt-2 text-muted-foreground">Ce que tu as rencontré, ce qui se consolide et ce qui mérite une révision.</p></header>
    <KnowledgeSummary summary={knowledge.summary} widgets />
    <p className="text-sm text-muted-foreground">À revoir est un rappel : une connaissance maîtrisée peut aussi être à revoir.</p>
    <nav aria-label="Filtrer les connaissances" className="knowledge-filters flex gap-2 overflow-x-auto pb-2">
      {KNOWLEDGE_FILTERS.map((f) => <Link key={f.value} href={`/protected/knowledge?filter=${f.value}`} aria-current={f.value === filter ? "page" : undefined}
        className={`progression-link shrink-0 whitespace-nowrap rounded-full border px-4 no-underline ${f.value === filter ? "border-primary bg-primary/5 font-semibold" : "text-muted-foreground"}`}>{f.label}</Link>)}
    </nav>
    {nodes.length === 0 ? <p role="status" className="rounded-card border border-card-border bg-card p-4">{knowledge.nodes.length === 0 ? "Tes premières sessions feront apparaître ici les connaissances rencontrées." : "Aucune connaissance dans ce filtre pour le moment."}</p>
      : <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{nodes.map((node) => <li key={node.knowledgeNodeId} style={{ "--domain-color": `var(--domain-${Object.hasOwn(DOMAIN_ICONS_V1, node.domain.slug) ? node.domain.slug : "neutral"})` } as CSSProperties} className="knowledge-node-card min-w-0 rounded-card border border-card-border bg-card p-4">
        <div className="flex items-start gap-3"><DomainIconV1 slug={node.domain.slug} /><div className="min-w-0"><h2 className="break-words text-base font-bold leading-snug">{node.title}</h2>
        <p className="mt-1 break-words text-xs text-muted-foreground">{node.domain.name} · {node.theme.name}</p></div></div>
        <div className="my-3 flex flex-wrap gap-2"><span className="euresia-status-pill knowledge-state text-xs font-medium" data-state={node.currentState}>{node.stateLabel}</span>{node.reviewDue && <span className="euresia-status-pill knowledge-state text-xs font-medium" data-state="review">À revoir</span>}</div>
        {node.lastSeenAt && <p className="text-xs leading-5 text-muted-foreground">Dernière activité : {formatRatingDate(node.lastSeenAt)}</p>}
        {!node.reviewDue && node.nextReviewAt && <p className="text-xs leading-5 text-muted-foreground">Prochaine révision : {formatRatingDate(node.nextReviewAt)}</p>}
        {node.missionId ? <Link className="progression-link knowledge-training-link mt-2 gap-2 text-brand-link" href={knowledgeTrainingPath(node)} prefetch={false}>S’entraîner <span aria-hidden="true">→</span><span className="sr-only"> : {node.title}</span></Link>
          : <p className="text-xs leading-5 text-muted-foreground">Entraînement indisponible pour le moment.</p>}
        {node.activeSessionId && <p className="text-xs leading-5 text-muted-foreground">Cette connaissance est dans ta session en cours : l’entraînement reprendra cette session dans son ordre.</p>}
      </li>)}</ul>}
    <p className="text-xs leading-5 text-muted-foreground">L’entraînement nourrit ton apprentissage. Les XP d’une même Mission restent soumis au délai de 24 h.</p>
  </main>;
}
