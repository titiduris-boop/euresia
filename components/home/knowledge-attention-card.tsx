import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { presentKnowledgeAttention } from "@/lib/progression/home-presentation-v1";
import type { PlayerProgressionV1 } from "@/lib/progression/player-progression-model-v1";

export function KnowledgeAttentionCard({ knowledge }: { knowledge: PlayerProgressionV1["knowledge"] }) {
  const attention = presentKnowledgeAttention(knowledge);
  return (
    <Card className="shadow-none">
      <CardHeader><h2 className="text-xl font-semibold">Ce qui mérite ton attention</h2></CardHeader>
      <CardContent>
        <p className="font-semibold">{attention.review}</p>
        {attention.fragile && <p className="mt-2 text-sm">{attention.fragile}</p>}
        <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <div className="flex gap-2"><dt>En apprentissage</dt><dd className="font-medium tabular-nums">{knowledge.learningCount}</dd></div>
          <div className="flex gap-2"><dt>Maîtrisé</dt><dd className="font-medium tabular-nums">{knowledge.masteredCount}</dd></div>
        </dl>
        {knowledge.reviewDueCount > 0 && (
          <p className="mt-3 text-xs leading-5 text-muted-foreground">Une connaissance maîtrisée peut aussi être à revoir.</p>
        )}
        <Link href="/protected/knowledge" className="progression-link mt-4">Voir ma connaissance</Link>
      </CardContent>
    </Card>
  );
}
