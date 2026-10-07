import { Badge } from "@/components/ui/badge";
import {
  getExpressIntention,
  type ExpressMissionContext as MissionContext,
} from "@/lib/learning/express-session-presentation";

export function ExpressMissionContext({ context, review = false }: { context: MissionContext; review?: boolean }) {
  const intention = getExpressIntention(context.intention);

  return (
    <section aria-label="Ta mission dans la session" className="mission-session-context text-xs text-muted-foreground">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs">
          {review ? `RÉVISION · Notion ${context.position} / ${context.totalSlots}` : `Session Express · Mission ${context.position} sur ${context.totalSlots}`}
        </p>
        {!review && <Badge variant="outline">{intention.label}</Badge>}
      </div>

    </section>
  );
}
