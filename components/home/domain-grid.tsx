import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { DomainIconV1 } from "@/components/design/domain-icon-v1";
import type { CSSProperties } from "react";
import { getHomeDomainAppearance, presentHomeRating } from "@/lib/progression/home-presentation-v1";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";

export function DomainGrid({ domains }: { domains: PlayerProgressionV1["domains"] }) {
  return (
    <section aria-labelledby="domains-title">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div><h2 id="domains-title" className="text-xl font-semibold lg:text-2xl">Explore ton cerveau</h2>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">Sept domaines pour découvrir tes forces.</p></div>
        <Link href="/jeu/cerveau" className="progression-link min-h-11 shrink-0 gap-1 text-sm">Voir l&apos;ensemble <ArrowUpRight aria-hidden="true" className="size-4" /></Link>
      </div>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {domains.map((domain) => {
          const rating = presentHomeRating(domain);
          const appearance = getHomeDomainAppearance(domain);
          return (
            <li key={domain.domainId} className="min-w-0 flex">
            <Link href={`/jeu/cerveau/${domain.slug}`} className="home-domain-card min-h-11 w-full cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring min-w-0 grid grid-cols-[44px_minmax(0,1fr)] gap-x-2 lg:grid rounded-card border border-card-border p-3 lg:p-3.5" data-strength={appearance.strength}
              style={{ "--domain-color": `var(${appearance.token})` } as CSSProperties}>
              <h3 className="col-span-2 min-w-0 break-words text-[13px] font-semibold leading-4 lg:text-sm">{domain.name}</h3>
              <div className="mt-1 flex items-center"><DomainIconV1 slug={domain.slug} /></div>
              <p className="mt-1 self-center text-[28px] leading-none font-bold tabular-nums lg:text-3xl">{rating.value}</p>
              <p className="col-span-2 mt-1 hidden text-[11px] leading-4 text-foreground lg:block">{rating.status}</p>
              <span aria-hidden="true" className="home-domain-mark col-span-2 mt-1.5 block h-[3px] w-full rounded-full" />
            </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
