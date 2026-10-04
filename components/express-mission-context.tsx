import { Badge } from "@/components/ui/badge";
import {
  getExpressIntention,
  type ExpressMissionContext as MissionContext,
} from "@/lib/learning/express-session-presentation";

export function ExpressMissionContext({ context }: { context: MissionContext }) {
  const intention = getExpressIntention(context.intention);

  return (
    <section aria-label="Ta mission dans la session" className="mission-session-context text-xs text-muted-foreground">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs">
          Session Express · Mission {context.position} sur {context.totalSlots}
        </p>
        <Badge variant="outline">{intention.label}</Badge>
      </div>

    </section>
  );
}
