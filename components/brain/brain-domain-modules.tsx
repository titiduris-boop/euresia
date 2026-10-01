import Link from "next/link";
import type { CSSProperties } from "react";
import type { BrainDomainPresentationV1 } from "@/lib/progression/brain-presentation-v1";
import { KnowledgeSummary } from "@/components/knowledge/knowledge-summary";

/** VISUAL PLACEHOLDER UNTIL FIGMA BRAIN ASSET. Replace only this renderer. */
export function BrainDomainModules({ domains }: { domains: readonly BrainDomainPresentationV1[] }) {
  return <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {domains.map((domain) => <li key={domain.slug} className="home-domain-card min-w-0 rounded-xl border p-5" data-strength={domain.intensity}
      style={{ "--domain-color": `var(${domain.colorToken})` } as CSSProperties}>
      <span aria-hidden="true" className="home-domain-mark mb-3 block h-2 w-8 rounded-full" />
      <h2 className="break-words text-lg font-semibold"><Link className="progression-link text-lg" href={domain.href}>{domain.name}</Link></h2>
      <p className="mt-3 text-2xl font-semibold tabular-nums">{domain.rating.value} <span className="text-sm">KR</span></p>
      <p className="mt-1 text-sm text-muted-foreground">{domain.rating.status}</p>
      <p className="my-4 text-sm">{domain.intensityLabel}</p>
      <KnowledgeSummary summary={domain.knowledge} showSeen />
    </li>)}
  </ul>;
}
