"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { X, ArrowRight } from "lucide-react";
import type { BrainDomainPresentationV1 } from "@/lib/progression/brain-presentation-v1";
import { DomainIconV1 } from "@/components/design/domain-icon-v1";
import { KnowledgeSummary } from "@/components/knowledge/knowledge-summary";
import { Button } from "@/components/ui/button";
import { BrainVisualV2 } from "./brain-visual-v2";

const PLACEMENTS = { history: "left-top", geography: "left-middle", economics: "left-bottom", science: "right-top", "arts-culture": "right-middle", "politics-institutions": "right-bottom", sport: "bottom" } as const;
const ORDER = ["history", "geography", "economics", "science", "arts-culture", "politics-institutions", "sport"];
export function BrainExplorerV2({ domains }: { domains: readonly BrainDomainPresentationV1[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  useEffect(() => {
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) { setPreview(null); setSelected(null); }
    }
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, []);
  return <BrainExplorerViewV2 rootRef={rootRef} domains={domains} selected={selected} preview={preview} onSelect={setSelected} onPreview={setPreview} />;
}

export function BrainExplorerViewV2({ domains, selected, preview, onSelect, onPreview, rootRef }: {
  rootRef?: React.Ref<HTMLElement>; domains: readonly BrainDomainPresentationV1[]; selected: string | null; preview: string | null;
  onSelect: (slug: string | null) => void; onPreview: (slug: string | null) => void;
}) {
  const active = domains.find(domain => domain.slug === (preview ?? selected)) ?? null;
  return <section ref={rootRef} aria-label="Explorer les domaines" className="brain-explorer-v2 space-y-4"
    onKeyDown={event => { if (event.key === "Escape") { onPreview(null); onSelect(null); event.stopPropagation(); } }}
    onPointerLeave={event => { if (event.pointerType === "mouse") onPreview(null); }}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) onPreview(null); }}>
    <div className="brain-stage-v2">
      <BrainVisualV2 domains={domains} activeSlug={active?.slug ?? null} onPreview={onPreview} onSelect={onSelect} />
      {ORDER.map(slug => domains.find(domain => domain.slug === slug)).filter((domain): domain is BrainDomainPresentationV1 => Boolean(domain)).map(domain => <button
        key={domain.slug} type="button" data-domain={domain.slug} data-placement={PLACEMENTS[domain.slug as keyof typeof PLACEMENTS]} data-active={active?.slug === domain.slug}
        className="brain-control-v2 min-h-11 min-w-0 rounded-card border border-card-border bg-card p-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-3"
        style={{ "--domain-color": `var(${domain.colorToken})` } as CSSProperties}
        aria-pressed={selected === domain.slug} aria-expanded={active?.slug === domain.slug} aria-controls="brain-context-v2"
        onPointerEnter={event => { if (event.pointerType === "mouse") onPreview(domain.slug); }}
        onFocus={() => onPreview(domain.slug)} onClick={() => onSelect(domain.slug)}>
        <DomainIconV1 slug={domain.slug} /><span className="min-w-0 break-words text-[11px] font-semibold sm:text-sm">{domain.name}</span>
        <span className="text-sm font-bold tabular-nums sm:text-lg">{domain.rating.value}<span className="sr-only"> KR</span></span>
      </button>)}
      {active && <div id="brain-context-v2" className="brain-popover-v2" data-placement={PLACEMENTS[active.slug as keyof typeof PLACEMENTS]}>
        <BrainDomainContextV2 domain={active} onClose={() => { onPreview(null); onSelect(null); }} />
      </div>}
    </div>
    <p aria-live="polite" className="sr-only">{active ? `Détails ${active.name}` : "Aucun domaine sélectionné"}</p>
    {!active && <p className="text-center text-xs leading-5 text-muted-foreground">Survole ou touche une zone pour explorer ton cerveau. Au clavier, sélectionne un domaine.</p>}
  </section>;
}

export function BrainDomainContextV2({ domain, onClose }: { domain: BrainDomainPresentationV1; onClose?: () => void }) {
  return <section aria-label={`Détails ${domain.name}`} className="space-y-3 rounded-card border border-card-border bg-card p-4 shadow-xl">
    <div className="flex items-start gap-3"><DomainIconV1 slug={domain.slug} /><div className="min-w-0 flex-1">
      <h2 className="break-words text-lg font-semibold">{domain.name}</h2>
      <p className="text-lg font-bold tabular-nums">{domain.rating.value} <span className="text-xs font-normal">KR</span></p>
      <p className="text-xs text-muted-foreground">{domain.rating.status}</p>
    </div><Button type="button" variant="ghost" size="icon" aria-label="Fermer les détails du domaine" onClick={onClose}><X aria-hidden="true" /></Button></div>
    <p className="text-xs text-muted-foreground">{domain.intensityLabel}</p>
    <KnowledgeSummary summary={domain.knowledge} showSeen />
    <Link className="progression-link gap-2 text-brand-link" href={domain.href}>Explorer ce domaine <ArrowRight aria-hidden="true" className="size-4" /></Link>
  </section>;
}
