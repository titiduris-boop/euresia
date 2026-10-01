import Link from "next/link";
import type { BrainDomainPresentationV1 } from "@/lib/progression/brain-presentation-v1";
import { BrainDomainModules } from "./brain-domain-modules";

export function BrainOverview({ domains }: { domains: readonly BrainDomainPresentationV1[] }) {
  return <main className="mx-auto w-full max-w-4xl space-y-7 px-5 py-8 sm:py-12">
    <Link href="/protected" className="progression-link">← Retour à l’accueil</Link>
    <header><h1 className="text-3xl font-bold"><span aria-hidden="true">🧠 </span>Mon cerveau</h1>
      <p className="mt-3 text-muted-foreground">Ton niveau de culture générale en un coup d’œil.</p></header>
    <p className="text-sm text-muted-foreground">Le KR estime ton niveau. Les états décrivent les connaissances déjà rencontrées ; À revoir est un rappel transversal.</p>
    <BrainDomainModules domains={domains} />
    <Link href="/protected/knowledge" className="progression-link">Explorer ma connaissance</Link>
  </main>;
}
