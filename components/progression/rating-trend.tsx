import { formatRatingTrend } from "@/lib/progression/rating-history-presentation-v1";

export function RatingTrend({ delta }: { delta: number | null }) {
  return <span className="text-sm text-muted-foreground tabular-nums">{formatRatingTrend(delta)}</span>;
}
