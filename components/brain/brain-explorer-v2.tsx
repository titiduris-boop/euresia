"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DomainIconV1 } from "@/components/design/domain-icon-v1";
import { BrainVisualV2 } from "./brain-visual-v2";
import type { BrainDomainPresentationV1 } from "@/lib/progression/brain-presentation-v1";
import type { CSSProperties } from "react";

// Restore the proven card -> lit brain area preview without bringing back
// redundant dialogs or changing the seven direct domain destinations.
const ORBIT = [
  { slug: "history", slot: "left-top" },
  { slug: "geography", slot: "left-middle" },
  { slug: "economics", slot: "left-bottom" },
  { slug: "science", slot: "right-top" },
  { slug: "arts-culture", slot: "right-middle" },
  { slug: "politics-institutions", slot: "right-bottom" },
  { slug: "sport", slot: "bottom" },
] as const;

type ExplorerProps = { domains: readonly BrainDomainPresentationV1[] };
type ExplorerViewProps = ExplorerProps & {
  hoveredSlug: string | null;
  keyboardSlug: string | null;
  onHover: (slug: string | null) => void;
  onKeyboardFocus: (slug: string | null) => void;
};

export function BrainExplorerV2({ domains }: ExplorerProps) {
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [keyboardSlug, setKeyboardSlug] = useState<string | null>(null);
  return <BrainExplorerViewV2
    domains={domains}
    hoveredSlug={hoveredSlug}
    keyboardSlug={keyboardSlug}
    onHover={setHoveredSlug}
    onKeyboardFocus={setKeyboardSlug}
  />;
}

/** Pure view, also used by regression tests to validate each highlight. */
export function BrainExplorerViewV2({
  domains, hoveredSlug, keyboardSlug, onHover, onKeyboardFocus,
}: ExplorerViewProps) {
  const ordered = ORBIT.flatMap(({ slug, slot }) => {
    const domain = domains.find(item => item.slug === slug);
    return domain ? [{ domain, slot }] : [];
  });
  // Mouse/hover is temporary; keyboard focus stays highlighted until blur.
  const activeSlug = hoveredSlug ?? keyboardSlug;
  const activeDomain = ordered.find(({ domain }) => domain.slug === activeSlug)?.domain ?? null;

  return <section className="brain-explorer-v2 space-y-4" aria-label="Explorer les domaines du cerveau">
    <p className="text-center text-sm text-muted-foreground">
      Choisis un domaine pour voir ton score, tes thèmes et tes connaissances.
    </p>
    <nav aria-label="Domaines du cerveau" className="brain-orbit-v11">
      <div className="brain-orbit-center-v11" aria-hidden="true">
        <BrainVisualV2
          activeSlug={activeDomain?.slug ?? null}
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
          data-active={activeDomain?.slug === domain.slug}
          className="brain-control-v2 brain-domain-link-v11 min-w-0 flex h-full min-h-[116px] flex-col items-start gap-1 rounded-card border border-card-border p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          style={{ "--domain-color": `var(${domain.colorToken})` } as CSSProperties}
          onPointerEnter={event => {
            if (event.pointerType === "mouse" || event.pointerType === "pen") onHover(domain.slug);
          }}
          onPointerLeave={event => {
            if (event.pointerType === "mouse" || event.pointerType === "pen") onHover(null);
          }}
          onPointerCancel={() => onHover(null)}
          onFocus={event => {
            if (event.currentTarget.matches(":focus-visible")) onKeyboardFocus(domain.slug);
          }}
          onBlur={() => onKeyboardFocus(null)}
          onKeyDown={event => {
            if (event.key === "Escape") { onHover(null); onKeyboardFocus(null); }
          }}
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
    <p aria-live="polite" className="sr-only">
      {activeDomain ? `Aperçu du domaine : ${activeDomain.name}` : "Tous les domaines du cerveau"}
    </p>
  </section>;
}
