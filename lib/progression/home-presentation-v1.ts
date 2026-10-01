import type { PlayerProgressionV1 } from "./player-progression-model-v1";

type Rating = PlayerProgressionV1["knowledgeRating"];

/** Presentation only: retain historical facts, hide incomparable model versions. */
export function getHomeRatingDeltas(rating: Rating) {
  const snapshots = [...rating.history.snapshots].sort((a, b) =>
    Date.parse(a.date) - Date.parse(b.date) || a.id.localeCompare(b.id));
  const latest = snapshots.at(-1);
  const previous = snapshots.at(-2);
  const diagnostic = rating.history.initialDiagnostic
    ?? snapshots.find((snapshot) => snapshot.sourceType === "diagnostic");
  const aligned = rating.rating !== null && latest?.rating === rating.rating;
  return {
    fromPrevious: aligned && previous && latest?.modelVersion === previous.modelVersion
      ? rating.evolution.deltaFromPrevious : null,
    fromDiagnostic: aligned && diagnostic && latest?.modelVersion === diagnostic.modelVersion
      ? rating.evolution.deltaFromInitialDiagnostic : null,
  };
}

export function presentHomeRating(rating: Rating) {
  return {
    value: rating.rating === null ? "—" : Math.round(rating.rating).toLocaleString("fr-FR"),
    status: rating.rating === null ? "Pas encore estimé" : rating.productStatus,
    delta: getHomeRatingDeltas(rating).fromPrevious,
  };
}

export function formatHomeDelta(delta: number) {
  return `${delta > 0 ? "+" : ""}${delta.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} KR depuis la dernière estimation`;
}

export function presentKnowledgeAttention(knowledge: PlayerProgressionV1["knowledge"]) {
  const plural = (count: number) => count === 1 ? "connaissance" : "connaissances";
  return {
    review: knowledge.reviewDueCount > 0
      ? `${knowledge.reviewDueCount} ${plural(knowledge.reviewDueCount)} à revoir` : "Aucune révision en attente",
    fragile: knowledge.fragileCount > 0
      ? `${knowledge.fragileCount} ${plural(knowledge.fragileCount)} encore ${knowledge.fragileCount === 1 ? "fragile" : "fragiles"}` : null,
  };
}

// Stable product slugs → semantic CSS tokens. Palette lives only in globals.css.
const DOMAIN_TOKENS: Record<string, string> = {
  history: "--domain-history",
  geography: "--domain-geography",
  science: "--domain-science",
  "arts-culture": "--domain-arts-culture",
  economics: "--domain-economics",
  "politics-institutions": "--domain-politics-institutions",
  sport: "--domain-sport",
};

export function getHomeDomainAppearance(domain: PlayerProgressionV1["domains"][number]) {
  // Decorative intensity reflects persisted mastered states, never raw Mastery/Confidence.
  const { totalSeen, masteredCount } = domain.knowledge;
  const strength = totalSeen === 0 ? "unseen"
    : masteredCount / totalSeen >= 0.5 ? "consolidated" : "developing";
  return { token: DOMAIN_TOKENS[domain.slug] ?? "--domain-neutral", strength };
}
