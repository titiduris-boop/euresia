import type { CSSProperties } from "react";
import { getHomeDomainAppearance, presentHomeRating } from "@/lib/progression/home-presentation-v1";
import { presentRatingHistory } from "@/lib/progression/rating-history-presentation-v1";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";
import { RatingTrend } from "./rating-trend";

export function DomainEvolutionList({ domains }: { domains: PlayerProgressionV1["domains"] }) {
  return (
    <section aria-labelledby="domain-evolution-title">
      <h2 id="domain-evolution-title" className="text-xl font-semibold">Évolution par domaine</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Chaque variation compare les deux dernières estimations calculées de la même façon dans ce domaine.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {domains.map((domain) => {
          const current = presentHomeRating(domain);
          const history = presentRatingHistory(domain);
          const appearance = getHomeDomainAppearance(domain);
          return (
            <li key={domain.domainId} className="home-domain-card min-w-0 rounded-xl border p-5" data-strength={appearance.strength}
              style={{ "--domain-color": `var(${appearance.token})` } as CSSProperties}>
              <span aria-hidden="true" className="home-domain-mark mb-3 block h-2 w-8 rounded-full" />
              <h3 className="break-words text-base font-semibold">{domain.name}</h3>
              <p className="mt-3 text-3xl font-semibold tabular-nums">{current.value}<span className="text-sm font-normal">{domain.rating !== null && " KR"}</span></p>
              <p className="mt-1 text-sm text-muted-foreground">{current.status}</p>
              <p className="mt-3"><RatingTrend delta={history.delta} />{history.delta !== null && <span className="block text-xs text-muted-foreground">depuis la dernière estimation comparable</span>}</p>
              {domain.rating !== null && domain.history.snapshots.length > 0 && !history.aligned && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Le rating actuel ne correspond pas à la dernière estimation enregistrée.</p>}
              {history.hasModelChange && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Mode de calcul mis à jour : seules les estimations calculées de la même façon sont comparées.</p>}
              {history.hasMore && <p className="mt-2 text-xs text-muted-foreground">Historique récent et partiel.</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
