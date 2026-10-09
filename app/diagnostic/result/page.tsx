import { Suspense } from 'react';
import { DiagnosticResultV1_6 } from '@/components/diagnostic-result-v1-6';
export default function DiagnosticResultPage() {
  return <Suspense fallback={<p role="status" className="p-4">Préparation de ton estimation…</p>}><DiagnosticResultV1_6 kind="initial" /></Suspense>;
}
