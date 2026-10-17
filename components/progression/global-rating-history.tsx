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
        <h2 className="text-base font-semibold">Score de culture</h2>
        <p className="text-sm text-muted-foreground">{current.status.startsWith("V4")?"V4 Candidate 4 · basé sur les nouvelles missions vérifiées":"Une estimation de ta culture générale"}</p>
      </CardHeader>
      <CardContent className="rating-history-layout px-4 pb-4">
        <div className="rating-history-score">
        <div className="flex flex-wrap items-center gap-3"><p className="euresia-score text-4xl font-bold tracking-tight tabular-nums">{current.value}</p><RatingTrend delta={history.delta} /></div>
        <p className="mt-3 text-sm font-medium">{current.status}</p>
        <details className="app-disclosure"><summary className="min-h-11 cursor-pointer py-3 text-xs text-muted-foreground">À propos de ce score</summary>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{current.status.startsWith("V4")?"La méthode V4 démarre une nouvelle série de mesures. Les scores V0.1 précédents restent conservés dans l’historique, mais ne sont pas convertis artificiellement en V4. Un résultat partiel ne représente que les domaines observés.":"Cette estimation se précise au fil de tes sessions. Une baisse peut aussi refléter une meilleure connaissance de ton niveau."}</p>
          <dl className="mt-5 grid min-w-0 grid-cols-1 gap-4 whitespace-normal break-words text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Score actuel</dt><dd className="mt-1 font-medium tabular-nums">{current.value}</dd></div>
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

          {history.hasModelChange && <p className="mt-5 text-xs leading-relaxed text-muted-foreground">Les évolutions comparent deux estimations calculées selon la même méthode.</p>}
          {history.hasMore && <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Cet historique est récent et partiel : seules les 100 dernières estimations enregistrées sont disponibles ici.</p>}
        </details>
      </CardContent>
    </Card>
  );
}
