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
  return <BrainExplorerViewV2 domains={domains} selected={selected} preview={preview} onSelect={setSelected} onPreview={setPreview} />;
}

export function BrainExplorerViewV2({ domains, selected, preview, onSelect, onPreview, rootRef }: {
  rootRef?: React.Ref<HTMLElement>; domains: readonly BrainDomainPresentationV1[]; selected: string | null; preview: string | null;
  onSelect: (slug: string | null) => void; onPreview: (slug: string | null) => void;
}) {
  const selectedDomain = domains.find(domain => domain.slug === selected) ?? null;
  const active = domains.find(domain => domain.slug === (preview ?? selected)) ?? null;
  return <section ref={rootRef} aria-label="Explorer les domaines" className="brain-explorer-v2 flex flex-col gap-4"
    onKeyDown={event => { if (event.key === "Escape") { onPreview(null); onSelect(null); event.stopPropagation(); } }}
    onPointerLeave={event => { if (event.pointerType === "mouse") onPreview(null); }}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) onPreview(null); }}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="euresia-eyebrow">Vue d’ensemble</p>
      <Button variant="outline" aria-pressed={!active} onClick={() => { onPreview(null); onSelect(null); }}>Tout afficher</Button>
    </div>
    <div className="brain-stage-v2">
      <BrainVisualV2 activeSlug={active?.slug ?? null} ratings={domains.map(domain => ({ slug: domain.slug, rating: domain.ratingValue }))} priority />
      {ORDER.map(slug => domains.find(domain => domain.slug === slug)).filter((domain): domain is BrainDomainPresentationV1 => Boolean(domain)).map(domain => <button
        key={domain.slug} type="button" data-domain={domain.slug} data-placement={PLACEMENTS[domain.slug as keyof typeof PLACEMENTS]} data-active={active?.slug === domain.slug}
        className="brain-control-v2 min-h-11 min-w-0 rounded-card border border-card-border bg-card p-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-3"
        style={{ "--domain-color": `var(${domain.colorToken})` } as CSSProperties}
        aria-pressed={selected === domain.slug} aria-haspopup="dialog" aria-expanded={selected === domain.slug} aria-controls={selected === domain.slug ? "brain-context-v2" : undefined}
        onPointerEnter={event => { if (event.pointerType === "mouse") onPreview(domain.slug); }}
        onPointerLeave={event => { if (event.pointerType === "mouse") onPreview(null); }}
        onFocus={() => onPreview(domain.slug)} onClick={event => { event.currentTarget.focus({ preventScroll: true }); onPreview(null); onSelect(domain.slug); }}>
        <DomainIconV1 slug={domain.slug} /><span className="min-w-0 break-words text-[11px] font-semibold sm:text-sm">{domain.name}</span>
        <span className="text-sm font-bold tabular-nums sm:text-lg">{domain.rating.value}</span>
        <span className="brain-domain-intensity text-xs text-muted-foreground">{domain.intensityLabel}</span>
      </button>)}
    </div>
    {selectedDomain && <BrainDomainDialogV2 domain={selectedDomain} onClose={() => { onPreview(null); onSelect(null); }} />}
    <p aria-live="polite" className="sr-only">{active ? `Aperçu ${active.name}` : "Aucun domaine sélectionné"}</p>
    {!active && <p className="text-center text-xs leading-5 text-muted-foreground">Choisis un domaine pour voir ton profil en détail.</p>}
  </section>;
}

export function BrainDomainContextV2({ domain, onClose, titleId }: { domain: BrainDomainPresentationV1; onClose?: () => void; titleId?: string }) {
  return <section aria-label={`Détails ${domain.name}`} className="euresia-domain-context space-y-3 rounded-card border border-card-border bg-card p-4 shadow-elevated" style={{ "--domain-color": `var(${domain.colorToken})` } as CSSProperties}>
    <div className="flex items-start gap-3"><DomainIconV1 slug={domain.slug} /><div className="min-w-0 flex-1">
      <h2 id={titleId} className="break-words text-lg font-semibold">{domain.name}</h2>
      <p className="text-lg font-bold tabular-nums">{domain.rating.value}</p>
      <p className="text-xs text-muted-foreground">{domain.rating.status}</p>
    </div><Button type="button" variant="ghost" size="icon" aria-label="Fermer les détails du domaine" onClick={onClose}><X aria-hidden="true" /></Button></div>
    <p className="text-xs text-muted-foreground">{domain.intensityLabel}</p>
    <KnowledgeSummary summary={domain.knowledge} showSeen />
    <Link className="progression-link gap-2 text-brand-link" href={domain.href}>Explorer ce domaine <ArrowRight aria-hidden="true" className="size-4" /></Link>
  </section>;
}

function BrainDomainDialogV2({ domain, onClose }: { domain: BrainDomainPresentationV1; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog?.showModal();
    return () => {
      dialog?.close();
      // Native dialog restores focus; explicitly cover browsers that do not.
      if (opener && document.activeElement !== opener) opener.focus({ preventScroll: true });
    };
  }, []);
  function dismiss() {
    dialogRef.current?.close();
    closeRef.current();
  }
  return <dialog ref={dialogRef} id="brain-context-v2" aria-modal="true" aria-labelledby="brain-domain-dialog-title"
    className="brain-domain-dialog-v2"
    onKeyDown={event => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); dismiss(); }
      if (event.key === "Tab") {
        const controls = event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]');
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    }} onCancel={event => { event.preventDefault(); dismiss(); }}
    onClick={event => { if (event.target === event.currentTarget) {
      const bounds = event.currentTarget.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dismiss();
    } }}>
    <BrainDomainContextV2 domain={domain} titleId="brain-domain-dialog-title" onClose={dismiss} />
    <Button variant="outline" className="mt-3 w-full" onClick={dismiss}>Tout afficher</Button>
  </dialog>;
}
