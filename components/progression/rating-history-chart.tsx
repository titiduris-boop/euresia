import { useId } from "react";
import { describeRatingHistory, formatRatingDate, type RatingHistoryPoint } from "@/lib/progression/rating-history-presentation-v1";

/** Presentation only. Every marker is a real, already selected snapshot. */
export function RatingHistoryChart({ points }: { points: readonly RatingHistoryPoint[] }) {
  const id = useId();
  const summary = describeRatingHistory(points);
  if (points.length === 0) return <p className="text-sm text-muted-foreground">{summary}</p>;

  // Fixed KR scale: small adjustments must not look like dramatic swings.
  // X is sequence order, explicitly labelled; it is not elapsed time.
  const coordinates = points.map((point, index) => ({
    x: points.length === 1 ? 194 : 38 + index * 312 / (points.length - 1),
    y: 148 - point.rating * 128 / 1000,
  }));
  return (
    <figure className="rating-history-chart min-w-0" data-sparse={points.length < 3}>
      {/* Extra left gutter keeps the four-digit Y label inside the SVG viewport. */}
      <svg viewBox="-16 0 376 172" role="img" aria-labelledby={`${id}-title ${id}-description`} className="mx-auto block w-full max-w-2xl">
        <title id={`${id}-title`}>Évolution récente du Knowledge Rating</title>
        <desc id={`${id}-description`}>{summary} Échelle de 0 à 1 000 KR. Les points sont espacés par ordre d’estimation, pas selon le temps écoulé.</desc>
        <defs><linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--electric-blue)" stopOpacity="0.18" /><stop offset="100%" stopColor="var(--electric-blue)" stopOpacity="0" /></linearGradient></defs>
        {points.length > 1 && <path d={`M ${coordinates[0].x},148 ${coordinates.map(({ x, y }) => `L ${x},${y}`).join(" ")} L ${coordinates.at(-1)!.x},148 Z`} fill={`url(#${id}-fill)`} aria-hidden="true" />}
        {[0, 500, 1000].map((value) => {
          const y = 148 - value * 128 / 1000;
          return <g key={value} aria-hidden="true">
            <line x1="38" x2="350" y1={y} y2={y} stroke="hsl(var(--border))" />
            <text x="30" y={y + 4} textAnchor="end" fill="hsl(var(--muted-foreground))" fontSize="13">{value}</text>
          </g>;
        })}
        {points.length > 1 && <polyline points={coordinates.map(({ x, y }) => `${x},${y}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
        {coordinates.map(({ x, y }, index) => <circle key={index} cx={x} cy={y} r="3" fill="hsl(var(--card))" stroke="currentColor" strokeWidth="2">
          <title>{`${formatRatingDate(points[index].date)} : ${points[index].rating.toLocaleString("fr-FR")} KR`}</title>
        </circle>)}
      </svg>
      <figcaption className="mt-2 space-y-2 whitespace-normal break-words text-sm leading-relaxed text-muted-foreground">
        <p className="text-xs"><time dateTime={points[0].date}>{formatRatingDate(points[0].date)}</time>{points.length > 1 && <> — <time dateTime={points.at(-1)!.date}>{formatRatingDate(points.at(-1)!.date)}</time></>}</p>
        <p className="text-xs">Estimations successives · espacement régulier · échelle de 0 à 1 000 KR</p>
        <p>{summary}</p>
      </figcaption>
      <details className="mt-4 text-sm">
        <summary className="min-h-11 w-fit max-w-full cursor-pointer whitespace-normal break-words rounded-sm py-3 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Consulter les estimations affichées</summary>
        <ol tabIndex={0} aria-label="Estimations affichées" className="mt-3 max-h-60 space-y-2 overflow-y-auto rounded-sm px-1 text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {points.map((point, index) => <li key={index} className="flex flex-wrap justify-between gap-x-4 gap-y-1">
            <time dateTime={point.date}>{formatRatingDate(point.date)}</time>
            <span className="tabular-nums">{point.rating.toLocaleString("fr-FR")} KR</span>
          </li>)}
        </ol>
      </details>
    </figure>
  );
}
