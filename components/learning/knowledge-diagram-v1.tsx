import { knowledgeDiagramLabelsV1, type KnowledgeDiagramV1Data } from "@/lib/learning/knowledge-diagram-contract-v1";
import { Network } from "lucide-react";

export type KnowledgeDiagramDataV1 = { title: string; coreIdea: string; diagram?: KnowledgeDiagramV1Data; keyPoints?: readonly string[] };

/** A reading map only. Connections imply neither chronology nor causality. */
export function KnowledgeDiagramV1({ title, coreIdea, diagram, keyPoints }: KnowledgeDiagramDataV1) {
  const labels = knowledgeDiagramLabelsV1({ title, coreIdea, diagram, keyPoints });
  return <figure aria-label="Carte conceptuelle" className="knowledge-diagram-v1 relative min-w-0 rounded-[24px] border border-primary/10 bg-gradient-to-br from-primary/10 via-card to-primary/5 p-4 sm:p-6">
    <div className="knowledge-map-v1 relative grid min-w-0 gap-4 md:min-h-[200px]">
      <div className="knowledge-map-core-v1 relative z-10 mx-auto flex min-w-0 flex-col items-center gap-3 text-center">
        <span className="flex size-12 items-center justify-center rounded-full border border-primary/15 bg-card shadow-sm"><Network aria-hidden="true" className="size-5 text-brand-link" /></span>
        <p className="max-w-[220px] break-words text-sm font-semibold leading-5">{title}</p>
      </div>
      {labels.map((label, index) => <div key={index} data-side={index % 2 === 0 ? "left" : "right"} data-row={index < 2 ? "top" : "bottom"} className="knowledge-diagram-point-v1 relative z-10 flex min-w-0 items-start gap-2 rounded-[20px] bg-card/90 p-3 shadow-sm">
        <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-brand-link">{index + 1}</span>
        <p className="min-w-0 break-words whitespace-pre-line text-[13px] leading-5 text-foreground">{label}</p>
      </div>)}
      <svg aria-hidden="true" focusable="false" viewBox="0 0 600 240" preserveAspectRatio="none" className="knowledge-map-links-v1 pointer-events-none absolute inset-0 h-full w-full text-brand-link opacity-30">
        {labels.map((_, index) => <path key={index} d={[
          "M145 52 C225 52 230 120 300 120", "M455 52 C375 52 370 120 300 120",
          "M145 188 C225 188 230 120 300 120", "M455 188 C375 188 370 120 300 120",
        ][index]} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
      </svg>
    </div>
    <figcaption className="sr-only">{coreIdea} Les liens regroupent les idées sans indiquer un ordre ou une cause.</figcaption>
  </figure>;
}
