import { Badge } from "@/components/ui/badge";
import {
  getExpressIntention,
  type ExpressMissionSummary,
} from "@/lib/learning/express-session-presentation";

export function ExpressSessionSummary({ missions }: { missions: ExpressMissionSummary[] }) {
  return (
    <section aria-labelledby="session-summary-title" className="space-y-3">
      <h2 id="session-summary-title" className="text-lg font-semibold">Ce que tu as travaillé</h2>
      <ol className="space-y-3">
        {missions.map((mission) => (
          <li key={mission.position} className="space-y-2 rounded-lg border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">Mission {mission.position}</span>
              <Badge variant="outline">{getExpressIntention(mission.intention).label}</Badge>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="break-words font-medium">{mission.title}</p><span className="font-semibold">{mission.correctAnswers} / {mission.totalAnswers}</span></div>
          </li>
        ))}
      </ol>
      <p className="text-sm leading-6 text-muted-foreground">
        Chaque mission contribue à ton apprentissage. Les connaissances à revoir reviendront dans tes prochaines sessions.
      </p>
    </section>
  );
}
