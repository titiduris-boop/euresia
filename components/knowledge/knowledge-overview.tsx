import { KnowledgeTrainingLink } from "./knowledge-training-link";
import type { CSSProperties } from "react";
import { ProductIcon } from "@/components/brand/product-icon";
import { DomainIconV1, DOMAIN_ICONS_V1 } from "@/components/design/domain-icon-v1";
import Link from "next/link";
import type { PlayerKnowledgeV1 } from "@/lib/progression/player-knowledge-model-v1";
import { filterKnowledge, KNOWLEDGE_FILTERS, knowledgeFilterHref, knowledgeTrainingPath, type KnowledgeFilter } from "@/lib/progression/knowledge-presentation-v1";
import { formatRatingDate } from "@/lib/progression/rating-history-presentation-v1";
import { KnowledgeSummary } from "./knowledge-summary";

export function KnowledgeOverview({ knowledge, filter, domain="all", reviewEligibleCount=0 }: {
  knowledge: PlayerKnowledgeV1; filter:KnowledgeFilter; domain?:string; reviewEligibleCount?:number;
}) {
  const availableDomains=[...new Map(knowledge.nodes.map(n=>[n.domain.slug,n.domain])).values()]
    .sort((a,b)=>a.sortOrder-b.sortOrder || a.name.localeCompare(b.name));
  const selectedDomain=availableDomains.some(d=>d.slug===domain)?domain:"all";
  const nodes=filterKnowledge(knowledge.nodes,filter,selectedDomain);
  const filterLink=(label:string,href:string,current:boolean)=>(
    <Link key={href} href={href} aria-current={current?"page":undefined}
      className={`progression-link min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm no-underline ${current?"border-primary bg-primary/15 font-semibold text-foreground":"border-card-border text-muted-foreground"}`}>{label}</Link>
  );
  return <main className="knowledge-design mx-auto w-full max-w-[1200px] space-y-5 px-4 py-5 text-sm sm:px-6">
    <header className="mx-auto w-full max-w-2xl text-left">
      <h1 className="foundation-h1"><ProductIcon name="explore" className="mr-2" />Mes connaissances</h1>
      <p className="mt-2 text-muted-foreground">Retrouve, filtre et révise les notions que tu as découvertes.</p>
    </header>
    <KnowledgeSummary summary={knowledge.summary} widgets />
    {reviewEligibleCount>0&&<section className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-card-border bg-card p-4">
      <p className="text-sm font-medium">{reviewEligibleCount} notions méritent ton attention</p>
      <Link href="/jeu/revisions" className="progression-link min-h-11 rounded-control border px-4">Réviser mes priorités</Link>
    </section>}
    <section aria-label="Comprendre mes révisions" className="rounded-card border border-card-border bg-card/60 p-3 sm:p-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        Chaque connaissance possède un <strong className="text-foreground">état de maîtrise</strong> et, indépendamment, une date de <strong className="text-foreground">révision</strong>.
      </p>
      <details className="app-disclosure mt-2">
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Comment progresser et quand réviser ?</summary>
        <dl className="grid gap-3 pb-3 text-xs leading-relaxed text-muted-foreground sm:grid-cols-2">
          <div><dt className="font-semibold text-foreground">En apprentissage</dt><dd>Maîtrise encore inférieure à 55 % : continue de t&apos;entraîner.</dd></div>
          <div><dt className="font-semibold text-foreground">À consolider</dt><dd>Maîtrise à partir de 55 %, mais pas encore toutes les preuves d&apos;une maîtrise durable.</dd></div>
          <div><dt className="font-semibold text-foreground">Maîtrisée</dt><dd>Il faut une dernière réponse correcte, une maîtrise d&apos;au moins 75 %, une confiance d&apos;au moins 65 % et trois révisions réussies et espacées.</dd></div>
          <div><dt className="font-semibold text-foreground">Révision à faire</dt><dd>La date de rappel est arrivée : ce rappel peut aussi concerner une notion maîtrisée.</dd></div>
        </dl>
        <p className="pb-2 text-xs leading-relaxed text-muted-foreground">Les réussites espacées allongent les rappels : 1, 3, 7, 14, 30 puis 60 jours. Une mauvaise réponse ou un indice ramène généralement le prochain rappel au lendemain.</p>
        <p className="pb-2 text-xs leading-relaxed text-muted-foreground">Ces états servent à organiser tes révisions. Ils ne sont pas les niveaux du score de culture V4 : ses calculs reposent sur les missions vérifiées.</p>
        <Link href="/jeu/revisions" className="progression-link inline-flex min-h-11 rounded-control border border-card-border px-4">Commencer une révision</Link>
      </details>
    </section>
    <section aria-label="Filtres des savoirs" className="knowledge-filter-panel space-y-3 rounded-card border border-card-border bg-card/60 p-3">
      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">État ou révision</h2>
        <nav aria-label="Filtrer par état" className="knowledge-filters flex gap-2 overflow-x-auto pb-1">
          {KNOWLEDGE_FILTERS.map(f=>filterLink(f.label,knowledgeFilterHref(f.value,selectedDomain),f.value===filter))}
        </nav>
      </div>
      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Domaine</h2>
        <nav aria-label="Filtrer par domaine" className="knowledge-domain-filters flex gap-2 overflow-x-auto pb-1">
          {filterLink("Tous les domaines",knowledgeFilterHref(filter,"all"),selectedDomain==="all")}
          {availableDomains.map(d=>filterLink(d.name,knowledgeFilterHref(filter,d.slug),selectedDomain===d.slug))}
        </nav>
      </div>
      <p aria-live="polite" className="text-xs text-muted-foreground">{nodes.length} connaissance{nodes.length>1?"s":""} affichée{nodes.length>1?"s":""}</p>
    </section>
    {nodes.length===0
      ? <p role="status" className="rounded-card border border-card-border bg-card p-4">
        {knowledge.nodes.length===0?"Tes premières sessions feront apparaître ici les connaissances rencontrées.":"Aucune connaissance dans ces filtres. Essaie un autre domaine ou état."}
      </p>
      : <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {nodes.map(node=><li key={node.knowledgeNodeId} style={{"--domain-color":`var(--domain-${Object.hasOwn(DOMAIN_ICONS_V1,node.domain.slug)?node.domain.slug:"neutral"})`} as CSSProperties}
            className="knowledge-node-card min-w-0 rounded-card border border-card-border bg-card p-3">
          <div className="flex items-start gap-3"><DomainIconV1 slug={node.domain.slug}/><div className="min-w-0">
            <h2 className="break-words text-base font-bold leading-snug">{node.title}</h2>
            <p className="mt-1 break-words text-xs text-muted-foreground">{node.domain.name} · {node.theme.name}</p>
          </div></div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="euresia-status-pill knowledge-state text-xs font-medium" data-state={node.currentState} aria-label={`État : ${node.stateLabel}`}>{node.stateLabel}</span>
            {node.reviewDue&&<span className="euresia-status-pill knowledge-state text-xs font-medium" data-state="review">Révision à faire</span>}
          </div>
          {node.lastSeenAt&&<p className="mt-2 text-xs leading-5 text-muted-foreground">Dernière activité : {formatRatingDate(node.lastSeenAt)}</p>}
          {!node.reviewDue&&node.nextReviewAt&&<p className="text-xs leading-5 text-muted-foreground">Prochaine révision : {formatRatingDate(node.nextReviewAt)}</p>}
          {node.missionId?<KnowledgeTrainingLink href={knowledgeTrainingPath(node)} title={node.title}/>
            :<p className="text-xs leading-5 text-muted-foreground">Cette notion n’est pas encore disponible à l’entraînement.</p>}
          {node.activeSessionId&&<p className="text-xs leading-5 text-muted-foreground">Cette notion fait déjà partie de ta mission en cours.</p>}
        </li>)}
      </ul>}
    <p className="text-xs leading-relaxed text-muted-foreground">Reviens régulièrement : les rappels espacés t&apos;aident à mieux retenir.</p>
  </main>;
}
