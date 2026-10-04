import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatHomeDelta, presentHomeRating } from "@/lib/progression/home-presentation-v1";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";

export function KnowledgeRatingCard({ rating }: { rating: PlayerProgressionV1["knowledgeRating"] }) {
  const presentation = presentHomeRating(rating);
  return (
    <Card className="euresia-rating-card">
      <CardHeader className="p-4 pb-2 lg:p-5 lg:pb-3">
        <h2 className="text-base font-semibold lg:text-lg">Ton niveau de culture</h2>
      </CardHeader>
      <CardContent className="p-4 pt-0 lg:p-5 lg:pt-0">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1">
          <p className="euresia-score row-span-3 text-[48px] leading-none lg:text-[64px] font-extrabold tracking-tight tabular-nums">{presentation.value}</p>
          <p className="text-[13px] text-muted-foreground">Score de culture</p>
          <p className="text-[13px] font-medium">{presentation.status}</p>
          {presentation.delta !== null && (
            <p className="text-[13px] text-muted-foreground">{formatHomeDelta(presentation.delta)}</p>
          )}
        </div>
        {rating.estimateStatus === "initial_estimate" && (
          <p className="mt-2 max-w-xl text-[13px] leading-snug text-muted-foreground">
            Cette estimation se précise au fil de tes sessions et des domaines explorés.
          </p>
        )}
        {rating.rating === null && (
          <p className="mt-2 text-[13px] leading-snug text-muted-foreground">
            Tes sessions permettront de construire ton estimation.
          </p>
        )}
        <Link href="/protected/progression" className="progression-link mt-1">
          Voir ma progression
        </Link>
      </CardContent>
    </Card>
  );
}
