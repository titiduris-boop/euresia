import Link from "next/link";
import type { CSSProperties } from "react";
import { getHomeDomainAppearance, presentHomeRating } from "@/lib/progression/home-presentation-v1";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";

export function DomainGrid({ domains }: { domains: PlayerProgressionV1["domains"] }) {
  return (
    <section aria-labelledby="domains-title">
      <h2 id="domains-title" className="mb-4 text-xl font-semibold">Mes domaines</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {domains.map((domain) => {
          const rating = presentHomeRating(domain);
          const appearance = getHomeDomainAppearance(domain);
          return (
            <li key={domain.domainId} className="home-domain-card min-w-0 rounded-xl border p-4" data-strength={appearance.strength}
              style={{ "--domain-color": `var(${appearance.token})` } as CSSProperties}>
              <span aria-hidden="true" className="home-domain-mark mb-3 block h-2 w-8 rounded-full" />
              <h3 className="min-h-10 break-words text-sm font-semibold leading-5">{domain.name}</h3>
              <p className="mt-3 text-2xl font-semibold tabular-nums">{rating.value}</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{rating.status}</p>
            </li>
          );
        })}
      </ul>
      <Link href="/protected/brain" className="progression-link mt-4">Explorer mon cerveau</Link>
    </section>
  );
}
