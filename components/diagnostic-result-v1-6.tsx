import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { getAnalysisResultV1_6, type AnalysisKindV1_6 } from '@/lib/learning/diagnostic-two-stage-v1-6';
const estimate = (rating: number | null) => rating === null ? 'À explorer' : `≈ ${Math.round(rating / 50) * 50} / 1000`;
export async function DiagnosticResultV1_6({ kind }: { kind: AnalysisKindV1_6 }) {
  let result;
  try { result = await getAnalysisResultV1_6(kind); }
  catch { return <main className="mx-auto max-w-3xl space-y-4 p-4"><h1 className="text-2xl font-bold">Résultat temporairement indisponible</h1><p role="alert">Tes réponses sont conservées. Tu peux réessayer plus tard.</p><Button asChild><Link href="/jeu/profil">Mon profil</Link></Button></main>; }
  if (!result) redirect(kind === 'deep' ? '/jeu/profil/analyse' : '/diagnostic');
  return <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6">
    <header><h1 className="text-2xl font-bold">{kind === 'deep' ? 'Analyse approfondie' : 'Analyse succincte'} — résultats</h1><p className="mt-2 text-sm text-muted-foreground">{result.questionCount} réponses enregistrées{kind === 'deep' ? `, soit ${result.totalCount} questions avec ton analyse initiale` : ''}. Une estimation à affiner, pas une mesure exhaustive de tes connaissances.</p></header>
    <section className="rounded-card border border-card-border bg-card p-5"><h2 className="font-semibold">Ton repère de culture générale</h2><p className="mt-3 text-3xl font-bold tabular-nums">{estimate(result.global)}</p><p className="mt-3 text-sm text-muted-foreground">Ce résultat est un instantané de ton diagnostic, conservé dans l’ancien barème. Il est distinct du score officiel V4, calculé à partir des réponses de mission vérifiées.</p></section>
    <section className="rounded-card border border-card-border bg-card p-4"><h2 className="mb-3 text-lg font-semibold">Les sept domaines</h2><div className="divide-y">{result.domains.map(domain => <div key={domain.name} className="flex min-w-0 flex-wrap justify-between gap-2 py-3"><span className="min-w-0 break-words font-medium">{domain.name}</span><span className="tabular-nums text-muted-foreground">{estimate(domain.rating)}</span></div>)}</div></section>
    {kind === 'initial' ? <p className="text-sm text-muted-foreground">Tu peux compléter cette première estimation avec 30 nouvelles questions, dans l’analyse approfondie facultative de Mon profil.</p> : <p className="text-sm text-muted-foreground">Ce résultat reprend le diagnostic initial et la dernière analyse approfondie terminée. Les précédents résultats sont conservés ; une nouvelle passation est possible après sept jours si le contenu le permet.</p>}
    <div className="flex flex-wrap gap-3"><Button asChild className="min-h-11"><Link href="/jeu/profil">Mon profil</Link></Button><Button asChild variant="outline" className="min-h-11"><Link href="/jeu">Continuer à progresser</Link></Button></div>
  </main>;
}
