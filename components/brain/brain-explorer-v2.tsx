import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DomainIconV1 } from "@/components/design/domain-icon-v1";
import { BrainVisualV2 } from "./brain-visual-v2";
import type { BrainDomainPresentationV1 } from "@/lib/progression/brain-presentation-v1";
import type { CSSProperties } from "react";

const ORDER = ["history","geography","economics","science","arts-culture","politics-institutions","sport"];

export function BrainExplorerV2({ domains }: { domains: readonly BrainDomainPresentationV1[] }) {
  const ordered=ORDER.map(slug=>domains.find(domain=>domain.slug===slug))
    .filter((domain):domain is BrainDomainPresentationV1=>Boolean(domain));
  return <section className="brain-explorer-v2 space-y-3" aria-label="Explorer les domaines du cerveau">
    <div className="grid items-center gap-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6">
      <div className="brain-compact-visual mx-auto w-full max-w-[152px] sm:max-w-[210px] lg:max-w-[220px]">
        <BrainVisualV2 activeSlug={null} ratings={domains.map(domain=>({slug:domain.slug,rating:domain.ratingValue}))} priority />
      </div>
      <div className="min-w-0 space-y-3">
        <p className="text-center text-sm text-muted-foreground lg:text-left">Choisis un domaine pour voir ton score, tes thèmes et tes connaissances.</p>
        <ul className="brain-domain-grid-v11 grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3">
          {ordered.map(domain=><li key={domain.slug} className="min-w-0">
            <Link href={domain.href} data-domain={domain.slug} className="brain-control-v2 brain-domain-link-v11 flex h-full min-h-[116px] flex-col items-start gap-1 rounded-card border border-card-border p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              style={{"--domain-color":`var(${domain.colorToken})`} as CSSProperties}>
              <span className="flex w-full items-center justify-between gap-1"><DomainIconV1 slug={domain.slug}/><ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground"/></span>
              <span className="min-w-0 break-words text-sm font-semibold leading-snug">{domain.name}</span>
              <span className="text-lg font-extrabold tabular-nums">{domain.rating.value}</span>
              <span className="text-[11px] leading-4 text-muted-foreground">{domain.rating.status}</span>
            </Link>
          </li>)}
        </ul>
      </div>
    </div>
  </section>;
}
