import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { presentHomeRating } from "@/lib/progression/home-presentation-v1";
import { formatRatingDate, presentRatingHistory } from "@/lib/progression/rating-history-presentation-v1";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";
import { RatingHistoryChart } from "./rating-history-chart";
import { RatingTrend } from "./rating-trend";

export function GlobalRatingHistory({ rating }: { rating: PlayerProgressionV1["knowledgeRating"] }) {
  const current = presentHomeRating(rating);
  const history = presentRatingHistory(rating);
  return (
    <Card className="euresia-rating-card rating-history-panel">
      <CardHeader className="p-4">
        <h2 className="text-base font-semibold">Knowledge Rating</h2>
        <p className="text-sm text-muted-foreground">Ton niveau de culture générale estimé</p>
      </CardHeader>
      <CardContent className="rating-history-layout px-4 pb-4">
        <div className="rating-history-score">
        <div className="flex flex-wrap items-center gap-3"><p className="euresia-score text-4xl font-bold tracking-tight tabular-nums">{current.value} <span className="text-sm tracking-normal">KR</span></p><RatingTrend delta={history.delta} /></div>
        <p className="mt-3 text-sm font-medium">{current.status}</p>
        <details className="app-disclosure"><summary className="min-h-11 cursor-pointer py-3 text-xs text-muted-foreground">Comprendre cette estimation</summary>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Cette estimation se précise au fil de tes sessions. Une baisse peut aussi refléter une meilleure connaissance de ton niveau.</p>
          <dl className="mt-5 grid min-w-0 grid-cols-1 gap-4 whitespace-normal break-words text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Rating actuel</dt><dd className="mt-1 font-medium tabular-nums">{current.value}{rating.rating !== null && " KR"}</dd></div>
            <div><dt className="text-muted-foreground">Depuis la dernière estimation comparable</dt><dd className="mt-1"><RatingTrend delta={history.delta} /></dd></div>
            {history.lastEstimateDate && <div><dt className="text-muted-foreground">Dernière estimation enregistrée</dt><dd className="mt-1"><time dateTime={history.lastEstimateDate}>{formatRatingDate(history.lastEstimateDate)}</time></dd></div>}
            {history.points.length > 0 && <div><dt className="text-muted-foreground">Estimations comparables récentes</dt><dd className="mt-1 tabular-nums">{history.points.length}</dd></div>}
          </dl>
        </details>
        </div>
        <details className="rating-history-plot app-disclosure mt-3 border-t">
          <summary id="recent-rating-title" className="min-h-11 cursor-pointer py-3 font-semibold">Évolution récente</summary>
          {history.emptyMessage && <p className="mb-4 text-sm leading-relaxed text-muted-foreground">{history.emptyMessage}</p>}
          <RatingHistoryChart points={history.points} />

          {history.hasModelChange && <p className="mt-5 text-xs leading-relaxed text-muted-foreground">Le mode de calcul de ton rating a évolué. L’évolution affichée compare uniquement les estimations calculées de la même façon.</p>}
          {history.hasMore && <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Cet historique est récent et partiel : seules les 100 dernières estimations enregistrées sont disponibles ici.</p>}
        </details>
      </CardContent>
    </Card>
  );
}
