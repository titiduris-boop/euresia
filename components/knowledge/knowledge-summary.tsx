export type KnowledgeSummaryData = {
  totalSeen: number; reviewDueCount: number; fragileCount: number; learningCount: number; masteredCount: number;
};
export function KnowledgeSummary({ summary, showSeen = false, widgets = false }: { summary: KnowledgeSummaryData; showSeen?: boolean; widgets?: boolean }) {
  const counters = [
    ...(showSeen ? [["Vues", summary.totalSeen] as const] : []),
    ["À revoir", summary.reviewDueCount], ["À consolider", summary.fragileCount],
    ["En apprentissage", summary.learningCount], ["Maîtrisées", summary.masteredCount],
  ] as const;
  return <dl className={widgets ? "knowledge-summary-widgets grid grid-cols-2 gap-3 text-sm lg:grid-cols-4" : "flex flex-wrap gap-x-6 gap-y-3 text-sm"}>
    {counters.map(([label, count]) => <div key={label} data-state={label === "À revoir" ? "review" : label === "À consolider" ? "fragile" : label === "En apprentissage" ? "learning" : label === "Maîtrisées" ? "mastered" : undefined}><dt className="text-muted-foreground">{label}</dt><dd className="mt-1 font-semibold tabular-nums">{count}</dd></div>)}
  </dl>;
}
