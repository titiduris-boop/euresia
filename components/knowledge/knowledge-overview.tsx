import Link from "next/link";
import type { PlayerKnowledgeV1 } from "@/lib/progression/player-knowledge-model-v1";
import { filterKnowledge, KNOWLEDGE_FILTERS, knowledgeTrainingPath, type KnowledgeFilter } from "@/lib/progression/knowledge-presentation-v1";
import { formatRatingDate } from "@/lib/progression/rating-history-presentation-v1";
import { KnowledgeSummary } from "./knowledge-summary";

export function KnowledgeOverview({ knowledge, filter }: { knowledge: PlayerKnowledgeV1; filter: KnowledgeFilter }) {
  const nodes = filterKnowledge(knowledge.nodes, filter);
  return <main className="mx-auto w-full max-w-4xl space-y-7 px-5 py-8 sm:py-12">
    <Link href="/protected" className="progression-link">← Retour à l’accueil</Link>
    <header><h1 className="text-3xl font-bold">Ma connaissance</h1><p className="mt-3 text-muted-foreground">Ce que tu as rencontré, ce qui se consolide et ce qui mérite une révision.</p></header>
    <KnowledgeSummary summary={knowledge.summary} />
    <p className="text-sm text-muted-foreground">À revoir est un rappel : une connaissance maîtrisée peut aussi être à revoir.</p>
    <nav aria-label="Filtrer les connaissances" className="flex flex-wrap gap-2">
      {KNOWLEDGE_FILTERS.map((f) => <Link key={f.value} href={`/protected/knowledge?filter=${f.value}`} aria-current={f.value === filter ? "page" : undefined}
        className={`progression-link rounded-full border px-4 ${f.value === filter ? "border-primary font-semibold" : "text-muted-foreground"}`}>{f.label}</Link>)}
    </nav>
    {nodes.length === 0 ? <p role="status" className="rounded-xl border bg-card p-5">{knowledge.nodes.length === 0 ? "Tes premières sessions feront apparaître ici les connaissances rencontrées." : "Aucune connaissance dans ce filtre pour le moment."}</p>
      : <ul className="space-y-3">{nodes.map((node) => <li key={node.knowledgeNodeId} className="min-w-0 space-y-3 rounded-xl border bg-card p-5">
        <h2 className="break-words text-lg font-semibold">{node.title}</h2>
        <p className="break-words text-sm text-muted-foreground">{node.domain.name} · {node.theme.name}</p>
        <p className="text-sm font-medium">{node.stateLabel}{node.reviewDue && <span> · À revoir</span>}</p>
        {node.lastSeenAt && <p className="text-xs text-muted-foreground">Dernière activité : {formatRatingDate(node.lastSeenAt)}</p>}
        {!node.reviewDue && node.nextReviewAt && <p className="text-xs text-muted-foreground">Prochaine révision : {formatRatingDate(node.nextReviewAt)}</p>}
        {node.missionId ? <Link className="progression-link" href={knowledgeTrainingPath(node)} prefetch={false}>S’entraîner<span className="sr-only"> : {node.title}</span></Link>
          : <p className="text-xs text-muted-foreground">Entraînement indisponible pour le moment.</p>}
        {node.activeSessionId && <p className="text-xs text-muted-foreground">Cette connaissance est dans ta session en cours : l’entraînement reprendra cette session dans son ordre.</p>}
      </li>)}</ul>}
    <p className="text-xs leading-5 text-muted-foreground">L’entraînement nourrit ton apprentissage. Les XP d’une même Mission restent soumis au délai de 24 h.</p>
  </main>;
}
