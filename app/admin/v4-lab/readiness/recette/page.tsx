import Link from "next/link";
import {Suspense} from "react";
import {notFound} from "next/navigation";
import {requireAdminV1} from "@/lib/admin/admin-access-v1";
import {createAdminClient} from "@/lib/supabase/admin";
import {enabledCompletionReadOnlyV41012} from "@/lib/learning/v41012-completion-preview-guard";
import {CompletionReadOnlyRecetteV41012} from "@/components/admin/v41012-completion-readonly-recette";

export const metadata={title:"Recette authentifiée V4.10.12 — Eurésia",robots:{index:false,follow:false}};

async function ReadOnlyPreviewContent() {
  const actor=await requireAdminV1();
  if(actor.role!=="owner"&&actor.role!=="admin")notFound();
  const available=enabledCompletionReadOnlyV41012({
    flag:process.env.V41011_COMPLETION_READONLY_PREVIEW,
    vercelEnvironment:process.env.VERCEL_ENV,
    nodeEnvironment:process.env.NODE_ENV,
  });

  // No real run data is queried if the preview-only gate is disabled.
  let runs:{id:string;startedAt:string|null}[]=[];
  let queryFailed=false;
  if(available) {
    const {data,error}=await createAdminClient().from("mission_runs")
      .select("id,started_at")
      .eq("user_id",actor.id)
      .eq("status","in_progress")
      .order("started_at",{ascending:false})
      .limit(10);
    queryFailed=Boolean(error);
    if(data&&!error)runs=data.map(run=>({id:run.id,startedAt:run.started_at}));
  }

  return <main className="dark min-h-screen bg-[#0b1020] text-slate-100 [color-scheme:dark]">
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-7 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Eurésia · Laboratoire V4.10.12</p>
          <h1 className="mt-3 text-3xl font-semibold">Recette du parcours réel</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">Vérifier l&apos;état des réponses d&apos;une mission du compte administrateur sans la clôturer. Uniquement en prévisualisation ou en développement local.</p>
        </div>
        <Link href="/admin/v4-lab/readiness" className="rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10">← Préparation V4.10</Link>
      </header>
      <section className="rounded-xl border border-amber-300/25 bg-amber-300/[.05] p-4 text-sm text-amber-100">
        <strong>Scoring expérimental désactivé.</strong> Le test ne reconstruit pas les captures immuables V4.10.9, ne prouve pas l&apos;affichage navigateur et n&apos;écrit aucune progression. Le score V0.1 reste officiel.
      </section>
      {!available ? <section className="rounded-xl border border-white/10 bg-[#151d32] p-5 text-sm text-slate-300">
        Le précontrôle n&apos;est pas activé dans cet environnement. Aucun identifiant ni aucune mission n&apos;ont été consultés.
      </section> :
      queryFailed ? <section role="alert" className="rounded-xl border border-amber-300/25 p-5 text-sm text-amber-100">Les missions du compte n&apos;ont pas pu être chargées. Aucun test n&apos;a été exécuté.</section> :
      <CompletionReadOnlyRecetteV41012 runs={runs}/>}
      <p className="border-t border-white/10 pt-5 text-xs leading-relaxed text-slate-400">Accès limité aux comptes administrateurs. Seules les missions en cours du compte connecté sont proposées. Aucun historique des autres joueurs n&apos;est chargé ; l&apos;API retourne des volumes agrégés sans identifiant personnel.</p>
    </div>
  </main>;
}
export default function Page() {
  return <Suspense fallback={<main className="min-h-screen bg-[#0b1020] p-8 text-slate-300" role="status">Chargement de la recette en lecture seule…</main>}><ReadOnlyPreviewContent/></Suspense>;
}
