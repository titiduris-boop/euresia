import { DomainIconV1 } from "@/components/design/domain-icon-v1";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";
import { getHomeDomainAppearance, presentHomeRating } from "@/lib/progression/home-presentation-v1";
import { presentRatingHistory } from "@/lib/progression/rating-history-presentation-v1";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";
import { RatingTrend } from "./rating-trend";

export function DomainEvolutionList({ domains, compact = false }: { domains: PlayerProgressionV1["domains"]; compact?: boolean }) {
  const hasModelChange = domains.some((domain) => presentRatingHistory(domain).hasModelChange);

  return (
    <section aria-label="Progression par domaine">
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Les évolutions comparent deux estimations calculées selon la même méthode. En V4, un domaine sans nouvelle réponse vérifiée reste à découvrir.</p>
      {hasModelChange && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Mode de calcul mis à jour : seules les estimations calculées de la même façon sont comparées.</p>}
      <ul className={`mt-4 grid gap-2.5 ${compact ? "grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
        {domains.map((domain) => {
          const current = presentHomeRating(domain);
          const history = presentRatingHistory(domain);
          const appearance = getHomeDomainAppearance(domain);
          return (
            <li key={domain.domainId} className={`home-domain-card min-w-0 rounded-card border ${compact ? "p-3" : "p-4"}`} data-strength={appearance.strength}
              style={{ "--domain-color": `var(${appearance.token})` } as CSSProperties}>
              {compact ? <Link href={`/jeu/cerveau/${domain.slug}`} aria-label={`Explorer le domaine ${domain.name}`}
                className="block min-h-11 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <span className="flex items-center gap-2"><DomainIconV1 slug={domain.slug} />
                  <span className="min-w-0 flex-1 break-words text-xs font-semibold sm:text-sm">{domain.name}</span>
                  <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </span>
                <span className="mt-2 block text-xl font-bold tabular-nums">{current.value}</span>
                <span className="mt-1 block text-xs leading-5 text-muted-foreground">{current.status}</span>
                <span className="mt-1 block"><RatingTrend delta={history.delta} /></span>
              </Link> : <>
                <div className="flex items-center gap-3"><DomainIconV1 slug={domain.slug} />
                  <h3 className="break-words text-base font-semibold">{domain.name}</h3></div>
                <p className="mt-2 text-3xl font-extrabold tabular-nums">{current.value}</p>
                <p className="mt-1 text-sm text-muted-foreground">{current.status}</p>
                <p className="mt-3"><RatingTrend delta={history.delta} /></p>
              </>}
              <span aria-hidden="true" className="home-domain-mark mt-2 block h-[3px] w-full rounded-full" />
              {history.hasMore && <p className="mt-2 text-xs text-muted-foreground">Historique récent et partiel.</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
