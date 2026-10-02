import Link from "next/link";
import { Brain } from "lucide-react";
import type { BrainDomainPresentationV1 } from "@/lib/progression/brain-presentation-v1";
import { BrainExplorerV2 } from "./brain-explorer-v2";

export function BrainOverview({ domains }: { domains: readonly BrainDomainPresentationV1[] }) {
  return <main className="brain-design-v1 mx-auto w-full max-w-[1200px] space-y-4 px-4 py-5 text-sm sm:px-6">
    <Link href="/protected" className="progression-link">← Retour à l’accueil</Link>
    <header><h1 className="flex items-center gap-2 text-[28px] font-bold"><Brain aria-hidden="true" className="size-6 text-brand-link" />Mon cerveau</h1>
      <p className="mt-2 text-muted-foreground">Ton niveau de culture générale en un coup d’œil.</p></header>
    <p className="text-sm text-muted-foreground">Le KR estime ton niveau. Les états décrivent les connaissances déjà rencontrées ; À revoir est un rappel transversal.</p>
    <BrainExplorerV2 domains={domains} />
    <Link href="/protected/knowledge" className="progression-link">Explorer ma connaissance</Link>
  </main>;
}
