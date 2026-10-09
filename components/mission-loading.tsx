import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function MissionLoading() {
  return <main className="mission-focus mx-auto min-h-screen w-full max-w-[860px] space-y-4 px-4 py-4 sm:px-6">
    <Link href="/protected" className="mission-exit progression-link gap-2 rounded-control px-3"><ArrowLeft aria-hidden="true" className="size-4" />Retour à l’accueil</Link>
    <section role="status" aria-live="polite" className="mission-focus-header space-y-3">
      <p className="euresia-eyebrow">Mission</p>
      <p className="text-sm text-muted-foreground">Préparation…</p>
      <span aria-hidden="true" className="block h-1.5 rounded-full bg-primary/20 motion-safe:animate-pulse" />
    </section>
  </main>;
}
