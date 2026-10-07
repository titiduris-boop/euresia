import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { presentKnowledgeAttention } from "@/lib/progression/home-presentation-v1";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";

export function KnowledgeAttentionCard({ knowledge }: { knowledge: PlayerProgressionV1["knowledge"] }) {
  const attention = presentKnowledgeAttention(knowledge);
  const stats = [
    { label: "À revoir", count: knowledge.reviewDueCount, description: attention.review },
    { label: "À consolider", count: knowledge.fragileCount, description: attention.fragile ?? "Aucune notion à consolider" },
  ];
  return (
    <Card className="shadow-none">
      <CardHeader className="p-4 pb-0 lg:p-5 lg:pb-2"><h2 className="text-base leading-6 font-semibold">Ce qui mérite ton attention</h2></CardHeader>
      <CardContent className="p-4 pt-0 lg:p-5 lg:pt-0">
        <dl className="grid grid-cols-2 gap-2">
          {stats.map(({ label, count, description }) => (
            <div key={label} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-control bg-background min-h-12 px-3 py-2" aria-label={description}>
              <dt className="break-words text-[11px] leading-4 lg:text-xs text-muted-foreground">{label}</dt>
              <dd className="text-2xl leading-7 font-bold tabular-nums">{count}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-1 flex items-center gap-3">
          {knowledge.reviewDueCount === 0 && <p className="hidden min-w-0 flex-1 text-xs leading-[15px] text-muted-foreground lg:block">{attention.review}</p>}
          {knowledge.reviewDueCount > 0 && (
            <p className="hidden min-w-0 flex-1 break-words text-xs leading-[15px] text-muted-foreground lg:block">Une notion peut être maîtrisée et mériter un rappel.</p>
          )}
          <Link href="/protected/knowledge" aria-label="Voir mes connaissances" className="progression-link min-h-11 shrink-0"><span className="lg:hidden">Connaissances</span><span className="hidden lg:inline">Voir mes connaissances</span></Link>
        </div>
        {(knowledge.reviewDueCount > 0 || knowledge.fragileCount > 0 || knowledge.learningCount > 0) && <Link href="/protected/review" className="mt-3 inline-flex min-h-11 items-center rounded-control bg-primary px-4 font-semibold text-primary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">Réviser maintenant</Link>}
      </CardContent>
    </Card>
  );
}
