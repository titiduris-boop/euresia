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
  const hasReview = knowledge.reviewDueCount>0 || knowledge.fragileCount>0 || knowledge.learningCount>0;
  return (
    <Card className="shadow-none">
      <CardHeader className="p-4 pb-2 lg:p-5 lg:pb-2">
        <h2 className="text-lg font-semibold">Reprends ton apprentissage</h2>
        <p className="text-xs leading-relaxed text-muted-foreground">Retrouve tes savoirs et les notions à renforcer.</p>
      </CardHeader>
      <CardContent className="space-y-3 p-4 pt-0 lg:p-5 lg:pt-0">
        <dl className="grid grid-cols-2 gap-2">
          {stats.map(({ label, count, description }) => (
            <div key={label} className="grid min-h-16 min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-control bg-background px-3 py-3" aria-label={description}>
              <dt className="break-words text-xs leading-4 text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-bold tabular-nums">{count}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs leading-relaxed text-muted-foreground">{attention.review} {attention.fragile}</p>
        {knowledge.reviewDueCount>0&&<p className="text-xs text-muted-foreground">Une notion peut être maîtrisée et mériter un rappel.</p>}
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/jeu/savoirs" className="progression-link min-h-11 grow justify-center border border-card-border px-4">Voir mes savoirs</Link>
          {hasReview&&<Link href="/jeu/revisions" className="inline-flex min-h-11 grow items-center justify-center rounded-control bg-primary px-4 font-semibold text-primary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">Réviser maintenant</Link>}
        </div>
      </CardContent>
    </Card>
  );
}
