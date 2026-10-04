"use client";

import Link, { useLinkStatus } from "next/link";
import { LoaderCircle } from "lucide-react";

function TrainingLabel({ title }: { title: string }) {
  const { pending } = useLinkStatus();
  const preparing = pending;
  return <span className="inline-flex items-center gap-2" aria-live="polite" aria-busy={preparing}>
    {preparing ? <><LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />Préparation…</> : <>S’entraîner <span aria-hidden="true">→</span></>}
    <span className="sr-only"> : {title}</span>
  </span>;
}

export function KnowledgeTrainingLink({ href, title }: { href: string; title: string }) {
  // Keep prefetch off: this route resolves player state, then redirects to a Mission.
  // A click gives immediate feedback; hovering never starts a Mission or Session.
  return <Link href={href} prefetch={false} className="progression-link knowledge-training-link mt-2 gap-2 text-brand-link">
    <TrainingLabel title={title} />
  </Link>;
}
