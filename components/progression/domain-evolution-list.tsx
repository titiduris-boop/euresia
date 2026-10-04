import { DomainIconV1 } from "@/components/design/domain-icon-v1";
import type { CSSProperties } from "react";
import { getHomeDomainAppearance, presentHomeRating } from "@/lib/progression/home-presentation-v1";
import { presentRatingHistory } from "@/lib/progression/rating-history-presentation-v1";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";
import { RatingTrend } from "./rating-trend";

export function DomainEvolutionList({ domains }: { domains: PlayerProgressionV1["domains"] }) {
  const hasModelChange = domains.some((domain) => presentRatingHistory(domain).hasModelChange);

  return (
    <section aria-labelledby="domain-evolution-title">
      <h2 id="domain-evolution-title" className="text-xl font-semibold">Évolution par domaine</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Chaque variation compare les deux dernières estimations calculées de la même façon dans ce domaine.</p>
      {hasModelChange && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Mode de calcul mis à jour : seules les estimations calculées de la même façon sont comparées.</p>}
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {domains.map((domain) => {
          const current = presentHomeRating(domain);
          const history = presentRatingHistory(domain);
          const appearance = getHomeDomainAppearance(domain);
          return (
            <li key={domain.domainId} className="home-domain-card min-w-0 rounded-card border p-4" data-strength={appearance.strength}
              style={{ "--domain-color": `var(${appearance.token})` } as CSSProperties}>
              <div className="flex items-center gap-3"><DomainIconV1 slug={domain.slug} />
              <h3 className="break-words text-base font-semibold">{domain.name}</h3></div>
              <p className="mt-2 text-3xl font-extrabold tabular-nums">{current.value}<span className="text-sm font-normal">{domain.rating !== null && " KR"}</span></p>
              <p className="mt-1 text-sm text-muted-foreground">{current.status}</p>
              <p className="mt-3"><RatingTrend delta={history.delta} />{history.delta !== null && <span className="block text-xs text-muted-foreground">depuis la dernière estimation comparable</span>}</p>
              <span aria-hidden="true" className="home-domain-mark mt-3 block h-[3px] w-full rounded-full" />
              {history.hasMore && <p className="mt-2 text-xs text-muted-foreground">Historique récent et partiel.</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
