import { DomainIconV1 } from "@/components/design/domain-icon-v1";
import type { CSSProperties } from "react";
import { getHomeDomainAppearance, presentHomeRating } from "@/lib/progression/home-presentation-v1";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";

export function DomainGrid({ domains }: { domains: PlayerProgressionV1["domains"] }) {
  return (
    <section aria-labelledby="domains-title">
      <h2 id="domains-title" className="mb-3 text-xl lg:text-2xl font-semibold">Mes domaines</h2>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {domains.map((domain) => {
          const rating = presentHomeRating(domain);
          const appearance = getHomeDomainAppearance(domain);
          return (
            <li key={domain.domainId} className="home-domain-card min-w-0 grid grid-cols-[32px_minmax(0,1fr)] gap-x-2 lg:flex lg:flex-col rounded-card border border-card-border p-3 lg:p-3.5" data-strength={appearance.strength}
              style={{ "--domain-color": `var(${appearance.token})` } as CSSProperties}>
              <h3 className="col-span-2 min-w-0 text-[13px] font-semibold leading-4 lg:order-2 lg:mt-2 lg:text-sm">{domain.name}</h3>
              <div className="mt-1 flex items-center lg:order-1 lg:mt-0"><DomainIconV1 slug={domain.slug} /></div>
              <p className="mt-1 self-center text-[28px] leading-none font-bold tabular-nums lg:order-3 lg:self-start lg:mt-2 lg:text-3xl">{rating.value}</p>
              <p className="col-span-2 mt-1 lg:order-4 text-[11px] leading-4 text-foreground">{rating.status}</p>
              <span aria-hidden="true" className="home-domain-mark col-span-2 lg:order-5 mt-1.5 block h-[3px] w-6 rounded-full" />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
