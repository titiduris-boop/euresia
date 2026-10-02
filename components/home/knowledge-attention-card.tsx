import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { presentKnowledgeAttention } from "@/lib/progression/home-presentation-v1";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";

export function KnowledgeAttentionCard({ knowledge }: { knowledge: PlayerProgressionV1["knowledge"] }) {
  const attention = presentKnowledgeAttention(knowledge);
  const stats = [
    { label: "À revoir", count: knowledge.reviewDueCount, description: attention.review },
    { label: "Fragiles", count: knowledge.fragileCount, description: attention.fragile ?? "Aucune connaissance fragile" },
    { label: "En apprentissage", count: knowledge.learningCount },
    { label: "Maîtrisées", count: knowledge.masteredCount },
  ];
  return (
    <Card className="shadow-none">
      <CardHeader className="p-4 pb-0 lg:p-5 lg:pb-2"><h2 className="text-lg leading-6 font-semibold lg:text-xl">Ce qui mérite ton attention</h2></CardHeader>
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
          {knowledge.reviewDueCount === 0 && <p className="min-w-0 flex-1 text-xs leading-[15px] text-muted-foreground">{attention.review}</p>}
          {knowledge.reviewDueCount > 0 && (
            <p className="min-w-0 flex-1 break-words text-xs leading-[15px] text-muted-foreground">Une connaissance maîtrisée peut aussi être à revoir.</p>
          )}
          <Link href="/protected/knowledge" className="progression-link shrink-0">Voir mes connaissances</Link>
        </div>
      </CardContent>
    </Card>
  );
}
