import type { PlayerProgressionV1 } from "./player-progression-model-v1";

type Rating = PlayerProgressionV1["knowledgeRating"];

export type RatingHistoryPoint = { date: string; rating: number };

/** Never search backwards for a matching value: only the actual latest can align. */
export function presentRatingHistory(rating: Rating) {
  const ordered = [...rating.history.snapshots].sort((a, b) =>
    Date.parse(a.date) - Date.parse(b.date) || a.id.localeCompare(b.id));
  const latest = ordered.at(-1);
  const aligned = rating.rating !== null && latest?.rating === rating.rating;
  let start = ordered.length;
  if (aligned && latest) {
    start--;
    while (start > 0 && ordered[start - 1].modelVersion === latest.modelVersion) start--;
  }
  const points: RatingHistoryPoint[] = ordered.slice(start).map(({ date, rating }) => ({ date, rating }));
  const previous = points.at(-2);
  const delta = rating.rating !== null && previous
    ? Math.round((rating.rating - previous.rating) * 100) / 100 : null;
  const versions = new Set(ordered.map((snapshot) => snapshot.modelVersion));
  if (rating.history.initialDiagnostic) versions.add(rating.history.initialDiagnostic.modelVersion);
  return {
    points,
    delta,
    aligned,
    lastEstimateDate: latest?.date ?? null,
    hasModelChange: versions.size > 1,
    hasMore: rating.history.hasMore,
    emptyMessage: rating.rating === null
      ? "Tes sessions permettront de construire ton estimation."
      : !latest
        ? "Ton rating est disponible, mais aucune estimation n’a encore été enregistrée dans l’historique."
        : !aligned
          ? "Ton rating actuel ne correspond pas à la dernière estimation enregistrée. L’évolution comparable n’est pas disponible."
          : null,
  };
}

export function formatRatingTrend(delta: number | null) {
  if (delta === null) return "Pas assez de recul";
  if (delta === 0) return "Stable";
  return `${delta > 0 ? "+" : ""}${delta.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} KR`;
}

export function formatRatingDate(date: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(new Date(date));
}

export function describeRatingHistory(points: readonly RatingHistoryPoint[]) {
  if (points.length === 0) return "Aucune évolution comparable à afficher.";
  if (points.length === 1) return "Une seule estimation comparable : pas assez de recul pour observer une évolution.";
  const first = points[0];
  const last = points[points.length - 1];
  return `${points.length} estimations comparables, de ${first.rating.toLocaleString("fr-FR")} KR le ${formatRatingDate(first.date)} à ${last.rating.toLocaleString("fr-FR")} KR le ${formatRatingDate(last.date)}. Une hausse ou une baisse précise l’estimation de ton niveau.`;
}
