import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DomainIconV1 } from "@/components/design/domain-icon-v1";
import { BrainVisualV2 } from "./brain-visual-v2";
import type { BrainDomainPresentationV1 } from "@/lib/progression/brain-presentation-v1";
import type { CSSProperties } from "react";

// The visual belongs in the middle again on desktop, while all seven cards
// remain genuine links. DOM order is stable for keyboard and screen-reader users.
const ORBIT = [
  { slug: "history", slot: "left-top" },
  { slug: "geography", slot: "left-middle" },
  { slug: "economics", slot: "left-bottom" },
  { slug: "science", slot: "right-top" },
  { slug: "arts-culture", slot: "right-middle" },
  { slug: "politics-institutions", slot: "right-bottom" },
  { slug: "sport", slot: "bottom" },
] as const;

export function BrainExplorerV2({ domains }: { domains: readonly BrainDomainPresentationV1[] }) {
  const ordered = ORBIT.flatMap(({ slug, slot }) => {
    const domain = domains.find(item => item.slug === slug);
    return domain ? [{ domain, slot }] : [];
  });

  return <section className="brain-explorer-v2 space-y-4" aria-label="Explorer les domaines du cerveau">
    <p className="text-center text-sm text-muted-foreground">
      Choisis un domaine pour voir ton score, tes thèmes et tes connaissances.
    </p>
    <nav aria-label="Domaines du cerveau" className="brain-orbit-v11">
      <div className="brain-orbit-center-v11" aria-hidden="true">
        <BrainVisualV2
          activeSlug={null}
          ratings={domains.map(domain => ({ slug: domain.slug, rating: domain.ratingValue }))}
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 200px, 176px"
          priority
        />
      </div>
      {ordered.map(({ domain, slot }) => (
        <Link
          key={domain.slug}
          href={domain.href}
          data-domain={domain.slug}
          data-orbit={slot}
          className="brain-control-v2 brain-domain-link-v11 min-w-0 flex h-full min-h-[116px] flex-col items-start gap-1 rounded-card border border-card-border p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          style={{ "--domain-color": `var(${domain.colorToken})` } as CSSProperties}
        >
          <span className="flex w-full items-center justify-between gap-1">
            <DomainIconV1 slug={domain.slug} />
            <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          </span>
          <span className="min-w-0 break-words text-sm font-semibold leading-snug">{domain.name}</span>
          <span className="text-lg font-extrabold tabular-nums">{domain.rating.value}</span>
          <span className="text-[11px] leading-4 text-muted-foreground">{domain.rating.status}</span>
        </Link>
      ))}
    </nav>
  </section>;
}
