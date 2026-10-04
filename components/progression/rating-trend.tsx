import { formatRatingTrend } from "@/lib/progression/rating-history-presentation-v1";

export function RatingTrend({ delta }: { delta: number | null }) {
  return <span className="rating-trend text-sm text-muted-foreground tabular-nums" data-trend={delta === null ? "unknown" : delta > 0 ? "up" : delta < 0 ? "down" : "stable"}><span aria-hidden="true">{delta === null ? "" : delta > 0 ? "↑ " : delta < 0 ? "↓ " : "→ "}</span>{formatRatingTrend(delta)}</span>;
}
