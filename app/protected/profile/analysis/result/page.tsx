import { Suspense } from 'react';
import { DiagnosticResultV1_6 } from '@/components/diagnostic-result-v1-6';
import { requirePlayerEntryV1 } from '@/lib/progression/require-player-entry-v1';
async function Result() { await requirePlayerEntryV1('/jeu/profil/analyse/resultat'); return <DiagnosticResultV1_6 kind="deep" />; }
export default function DeepAnalysisResultPage() { return <Suspense fallback={<p role="status" className="p-4">Préparation du résultat…</p>}><Result /></Suspense>; }
