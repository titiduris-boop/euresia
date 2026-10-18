import { Suspense } from 'react';
import { DiagnosticRunner } from '@/components/diagnostic-runner';
import { createClient } from '@/lib/supabase/server';
import { requirePlayerEntryV1 } from '@/lib/progression/require-player-entry-v1';
import { getDeepAnalysisStateV1_6 } from '@/lib/learning/diagnostic-two-stage-v1-6';
import { redirect } from 'next/navigation';
async function AnalysisContent() {
  await requirePlayerEntryV1('/jeu/profil/analyse');
  const state = await getDeepAnalysisStateV1_6();
  if (state.status === 'completed' || state.status === 'cooldown') redirect('/jeu/profil/analyse/resultat');
  if (state.status === 'unavailable')
    return <main className="mx-auto max-w-3xl p-4"><p role="alert">L’analyse est momentanément indisponible. Tes résultats restent conservés.</p></main>;
  const client = await createClient();
  const { data, error } = await client.from('domains').select('id,name').eq('is_active', true).order('sort_order');
  if (error) return <main className="mx-auto max-w-3xl p-4"><p role="alert">Analyse temporairement indisponible. Ta progression reste enregistrée.</p></main>;
  return <DiagnosticRunner domains={data ?? []} kind="deep" />;
}
export default function DeepAnalysisPage() {
  return <Suspense fallback={<p role="status" className="p-4 text-muted-foreground">Préparation de l’analyse approfondie…</p>}><AnalysisContent /></Suspense>;
}
