import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatHomeDelta, presentHomeRating } from "@/lib/progression/home-presentation-v1";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";

export function KnowledgeRatingCard({ rating }: { rating: PlayerProgressionV1["knowledgeRating"] }) {
  const presentation = presentHomeRating(rating);
  return (
    <Card className="shadow-none">
      <CardHeader>
        <h2 className="text-base font-semibold">Knowledge Rating</h2>
        <p className="text-sm text-muted-foreground">Ton niveau de culture générale</p>
      </CardHeader>
      <CardContent>
        <p className="text-6xl font-bold tracking-tight tabular-nums">{presentation.value}</p>
        <p className="mt-3 text-sm font-medium">{presentation.status}</p>
        {presentation.delta !== null && (
          <p className="mt-2 text-sm text-muted-foreground">{formatHomeDelta(presentation.delta)}</p>
        )}
        {rating.estimateStatus === "initial_estimate" && (
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Cette estimation se précise au fil de tes sessions et des domaines explorés.
          </p>
        )}
        {rating.rating === null && (
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Tes sessions permettront de construire ton estimation.
          </p>
        )}
        <Link href="/protected/progression" className="mt-5 inline-block rounded-sm text-sm underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
          Voir ma progression
        </Link>
      </CardContent>
    </Card>
  );
}
