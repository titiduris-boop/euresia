import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Button } from '@/components/ui/button';
async function PauseContent() {
  const client = await createClient(); const { data: { user } } = await client.auth.getUser();
  if (!user) redirect('/auth/login');
  return <main className="mx-auto flex min-h-screen max-w-xl items-center px-4 py-6"><section className="w-full space-y-4 rounded-card border border-card-border bg-card p-5"><h1 className="text-2xl font-bold">À ton rythme</h1><p className="text-sm text-muted-foreground">Tes réponses validées sont enregistrées. Tu peux fermer cette page et reprendre ton analyse succincte à ta prochaine visite. Une réponse non envoyée n’est pas sauvegardée.</p><Button asChild className="min-h-11"><Link href="/diagnostic">Reprendre mon analyse</Link></Button></section></main>;
}
export default function PausePage() { return <Suspense fallback={<p role="status" className="p-4">Chargement…</p>}><PauseContent /></Suspense>; }
