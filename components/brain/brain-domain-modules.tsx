import { DomainIconV1 } from "@/components/design/domain-icon-v1";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { BrainDomainPresentationV1 } from "@/lib/progression/brain-presentation-v1";
import { KnowledgeSummary } from "@/components/knowledge/knowledge-summary";

/** VISUAL PLACEHOLDER UNTIL FIGMA BRAIN ASSET. Replace only this renderer. */
export function BrainDomainModules({ domains }: { domains: readonly BrainDomainPresentationV1[] }) {
  return <ul className="grid gap-3 sm:grid-cols-2">
    {domains.map((domain) => <li key={domain.slug} className="home-domain-card min-w-0 rounded-card border p-4" data-strength={domain.intensity}
      style={{ "--domain-color": `var(${domain.colorToken})` } as CSSProperties}>
      <div className="flex items-center gap-2"><DomainIconV1 slug={domain.slug} />
      <h2 className="break-words text-base font-semibold"><Link className="progression-link text-base no-underline" href={domain.href}>{domain.name}</Link></h2></div>
      <p className="mt-1 text-xl font-semibold tabular-nums">{domain.rating.value} <span className="text-sm">KR</span></p>
      <p className="mt-1 text-sm text-muted-foreground">{domain.rating.status}</p>
      <p className="my-2 text-xs">{domain.intensityLabel}</p>
      <KnowledgeSummary summary={domain.knowledge} showSeen />
    </li>)}
  </ul>;
}
