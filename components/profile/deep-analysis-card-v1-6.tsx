import Link from 'next/link';
import { Brain, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function DeepAnalysisCardV1_6({ status }: { status: 'not_started' | 'in_progress' | 'completed' | 'unavailable' }) {
  const label = status === 'completed' ? 'Terminée' : status === 'in_progress' ? 'En cours' : status === 'unavailable' ? 'Indisponible' : 'À réaliser';
  const cta = status === 'completed' ? 'Voir les résultats' : status === 'in_progress' ? 'Reprendre' : 'Lancer';
  return <section aria-labelledby="deep-analysis-title" className="my-6 min-w-0 rounded-card border border-brand-link/30 bg-card p-4 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><span className="rounded-xl bg-brand-link/10 p-3 text-brand-link"><Brain aria-hidden="true" className="size-6" /></span><span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{label}</span></div>
    <h2 id="deep-analysis-title" className="mt-4 text-xl font-bold">Analyse approfondie</h2>
    <p className="mt-2 max-w-2xl text-sm text-muted-foreground">30 nouvelles questions, en réponses libres, pour affiner ton estimation dans les sept domaines. Cette analyse est facultative et tu peux la reprendre plus tard.</p>
    {status === 'unavailable' ? <p role="status" className="mt-4 text-sm text-muted-foreground">L’analyse est temporairement indisponible. Tes résultats restent conservés.</p> : <Button asChild className="mt-4 h-auto min-h-11 max-w-full whitespace-normal"><Link href={status === 'completed' ? '/protected/profile/analysis/result' : '/protected/profile/analysis'}>{cta}<ArrowRight aria-hidden="true" className="ml-2 size-4 shrink-0" /></Link></Button>}
  </section>;
}
