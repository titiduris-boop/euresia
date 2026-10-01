export type KnowledgeSummaryData = {
  totalSeen: number; reviewDueCount: number; fragileCount: number; learningCount: number; masteredCount: number;
};
export function KnowledgeSummary({ summary, showSeen = false }: { summary: KnowledgeSummaryData; showSeen?: boolean }) {
  const counters = [
    ...(showSeen ? [["Vues", summary.totalSeen] as const] : []),
    ["À revoir", summary.reviewDueCount], ["Fragiles", summary.fragileCount],
    ["En apprentissage", summary.learningCount], ["Maîtrisées", summary.masteredCount],
  ] as const;
  return <dl className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
    {counters.map(([label, count]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="mt-1 font-semibold tabular-nums">{count}</dd></div>)}
  </dl>;
}
