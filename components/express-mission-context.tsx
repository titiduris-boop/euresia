import { Badge } from "@/components/ui/badge";
import {
  getExpressIntention,
  type ExpressMissionContext as MissionContext,
} from "@/lib/learning/express-session-presentation";

export function ExpressMissionContext({ context }: { context: MissionContext }) {
  const intention = getExpressIntention(context.intention);

  return (
    <section aria-label="Ta mission dans la session" className="space-y-2 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">
          Session Express · Mission {context.position} sur {context.totalSlots}
        </p>
        <Badge variant="outline">Objectif : {intention.label}</Badge>
      </div>
      <p className="text-sm leading-6 text-muted-foreground">{intention.description}</p>
    </section>
  );
}
