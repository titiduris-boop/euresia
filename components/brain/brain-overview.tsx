import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductIcon } from "@/components/brand/product-icon";
import type { BrainDomainPresentationV1 } from "@/lib/progression/brain-presentation-v1";
import { BrainExplorerV2 } from "./brain-explorer-v2";

export function BrainOverview({ domains }: { domains: readonly BrainDomainPresentationV1[] }) {
  return <main className="brain-design-v1 mx-auto w-full max-w-[1200px] space-y-4 px-4 py-5 text-sm sm:px-6">
    <header className="mx-auto max-w-2xl">
      <h1 className="flex items-center gap-2 text-[28px] font-bold"><ProductIcon name="brain" />Mon cerveau</h1>
      <p className="mt-2 max-w-[36ch] text-sm leading-relaxed text-muted-foreground">Explore tes forces dans les 7 domaines.</p>
    </header>
    <BrainExplorerV2 domains={domains} />
    <Link href="/jeu/savoirs" className="progression-link inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control border border-brand-link/40 bg-primary/5 px-5 font-semibold sm:w-auto">
      Explorer mes savoirs <ArrowRight aria-hidden="true" className="size-4" />
    </Link>
  </main>;
}
