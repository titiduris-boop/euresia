import Link from "next/link";
import {Suspense} from "react";
import {requireAdminV1} from "@/lib/admin/admin-access-v1";
import {assessCaptureTraceV495} from "@/lib/admin/scoring-snapshot-protocol-v4-9-5";
import {SNAPSHOT_SCENARIOS_V495} from "@/lib/admin/scoring-snapshot-fixtures-v4-9-5";

export const metadata={title:"V4.9.5 | Protocole de capture - Euresia",robots:{index:false,follow:false}};
type Props={searchParams:Promise<{scenario?:string}>};
const pretty:Record<string,string>={
  happy:"Mission sans conflit",retry:"Rejeu idempotent",overlap:"Diagnostic concurrent",
  "missing-version":"Version de question absente","cross-run":"Autre mission",
  "late-before":"Photo avant tardive",configuration:"Modèle modifié",
  "duplicate-conflict":"Rejeu contradictoire",pending:"Capture finale absente",
  coverage:"Nouveau domaine découvert",untrusted:"Origine non certifiée",
};
const textStatus:Record<string,string>={
  candidate_for_atomic_verification:"Cohérence simulée - transaction NON attestée",
  incomplete:"Preuves incomplètes",
  blocked:"Comparaison bloquée",
};
async function CaptureContent({searchParams}:Props){
  // Gate first, before generating any privileged response or importing DB clients.
  await requireAdminV1();
  const selectedId=(await searchParams).scenario;
  const selected=SNAPSHOT_SCENARIOS_V495.find(item=>item.id===selectedId)??SNAPSHOT_SCENARIOS_V495[0];
  const audit=assessCaptureTraceV495(selected.trace);
  const before=selected.trace.before,after=selected.trace.after;
  const blocked=audit.status==="blocked";
  return <main className="dark min-h-screen bg-[#0a1020] text-slate-100 [color-scheme:dark]">
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-7 sm:py-10">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">EURÉSIA · LABORATOIRE V4.9.5</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Avant &rarr; après : peut-on le prouver ?</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">Un banc de validation des futures captures. Tous les personnages, missions, niveaux et identifiants sont fictifs.</p>
        </div>
        <nav aria-label="Navigation du laboratoire" className="flex flex-wrap gap-2 text-xs">
          <Link href="/admin/v4-lab/history" className="rounded-lg border border-white/20 px-3 py-2 hover:bg-white/10">&larr; Historique V4.9.4</Link>
          <Link href="/admin/v4-lab/scoring" className="rounded-lg border border-violet-400/30 bg-violet-400/10 px-3 py-2 text-violet-200 hover:bg-violet-400/20">Comparateur V4.9.3 ↗</Link>
        </nav>
      </header>
      <section className="rounded-2xl border border-amber-400/25 bg-amber-400/[.05] p-4 text-sm leading-relaxed text-amber-100">
        <strong>Prototype non connecté :</strong> aucune lecture ni écriture Supabase. Une cohérence structurelle ne prouve ni l&apos;atomicité ni l&apos;authenticité d&apos;un snapshot. Aucun delta historique réel ne peut être calculé ici.
      </section>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.6fr)]">
        <section aria-label="Cas de test" className="rounded-2xl border border-white/10 bg-[#131b30] p-4 sm:p-5">
          <h2 className="text-lg font-semibold">11 scénarios de validation</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">Choisis une situation : les mauvaises preuves doivent fermer l&apos;accès au calcul.</p>
          <div className="mt-4 space-y-2">
            {SNAPSHOT_SCENARIOS_V495.map((item)=>{
              const result=assessCaptureTraceV495(item.trace);
              return <Link key={item.id} href={`/admin/v4-lab/capture?scenario=${encodeURIComponent(item.id)}`}
                aria-current={selected.id===item.id?"page":undefined}
                className={`block rounded-xl border p-3 transition-colors ${selected.id===item.id?"border-violet-400/60 bg-violet-400/10":"border-white/10 hover:border-white/25"}`}>
                <span className="block text-sm font-medium">{pretty[item.id]??item.title}</span>
                <span className="mt-1 block text-xs text-slate-400">{result.status==="blocked"?"Refusé":result.status==="incomplete"?"Incomplet":"Cohérent en simulation"}</span>
              </Link>;
            })}
          </div>
        </section>
        <section className="space-y-5">
          <div className="rounded-2xl border border-white/10 bg-[#131b30] p-5 sm:p-6">
            <p className="text-xs uppercase tracking-widest text-violet-300">Inspection de la simulation</p>
            <h2 className="mt-2 text-xl font-semibold">{pretty[selected.id]??selected.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{selected.description}</p>
            <p className={`mt-4 rounded-xl border px-3 py-2 text-sm ${blocked?"border-rose-400/25 bg-rose-400/10 text-rose-200":audit.status==="incomplete"?"border-amber-400/25 bg-amber-400/10 text-amber-100":"border-emerald-400/25 bg-emerald-400/10 text-emerald-200"}`}>
              {textStatus[audit.status]}
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-[#0a1223] p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Photo AVANT - fictive</p>
                <p className="mt-3 text-3xl font-semibold tabular-nums">{before?.globalRating?.toFixed(1)??"Indisponible"}</p>
                <p className="mt-2 text-xs text-slate-400">Révision {before?.revision??"-"} &middot; {before?.modelVersion??"aucun modèle"}</p>
              </div>
              <div className="rounded-xl border border-violet-400/20 bg-violet-400/[.07] p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-violet-200">Photo APRÈS - fictive</p>
                <p className="mt-3 text-3xl font-semibold tabular-nums">{after?.globalRating?.toFixed(1)??"Indisponible"}</p>
                <p className="mt-2 text-xs text-slate-400">Révision {after?.revision??"-"} &middot; {after?.modelVersion??"aucun modèle"}</p>
              </div>
            </div>
            <div className="mt-3 rounded-xl border border-white/10 bg-white/[.03] p-4">
              <p className="text-xs uppercase tracking-widest text-slate-400">Variation seulement synthétique</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums">{audit.syntheticExampleDelta===null?"Non calculable":`${audit.syntheticExampleDelta>=0?"+":""}${audit.syntheticExampleDelta.toFixed(2)} points`}</p>
              <p className="mt-2 text-xs text-slate-400">Historique réel : {audit.historicalDelta===null?"aucun delta attesté":"indisponible"}. Paires transactionnelles attestées : {audit.historicallyAttested?"oui":"non"}.</p>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#131b30] p-5 sm:p-6">
            <h3 className="text-base font-semibold">Contrôles d&apos;intégrité</h3>
            <p className="mt-2 text-xs text-slate-400">{audit.distinctAnswers} réponse(s) canonique(s) analysée(s). Ni identifiants, ni journaux réels.</p>
            {audit.issues.length? <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-rose-200">{audit.issues.map((issue,i)=><li key={`${i}-${issue}`}>{issue}</li>)}</ul>
            :<p className="mt-4 text-sm leading-relaxed text-emerald-200">Aucune incohérence structurelle détectée dans la simulation. La preuve transactionnelle reste à construire en base.</p>}
            {audit.warnings.map((warning,i)=><p key={`${i}-${warning}`} className="mt-3 text-sm text-amber-200">{warning}</p>)}
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#131b30] p-5 sm:p-6">
            <h3 className="text-base font-semibold">Journal d&apos;événements simulé</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm"><thead><tr className="border-b border-white/10 text-xs text-slate-400"><th className="pb-2">Révision</th><th className="pb-2">Source</th><th className="pb-2">Repère fictif</th></tr></thead>
                <tbody>{[...selected.trace.ledger].sort((a,b)=>a.revision-b.revision).map((event, index)=><tr key={event.id} className="border-b border-white/10"><td className="py-2 tabular-nums">{event.revision}</td><td className="py-2">{event.kind==="mission_answer"?"Mission":event.kind==="diagnostic_answer"?"Diagnostic":"Autre apprentissage"}</td><td className="py-2 font-mono text-xs text-slate-400">Événement {index + 1}</td></tr>)}</tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
      <footer className="border-t border-white/10 pt-5 text-xs leading-relaxed text-slate-400">V4.9.5 : prototype de protocole. Aucune modification de V0.1, des XP, des tentatives, de la base ou des données joueurs. Le prochain jalon exige un RPC testé en environnement d&apos;essai et une revue des droits RLS.</footer>
    </div>
  </main>;
}
export default function Page({searchParams}:Props){return <Suspense fallback={<main className="min-h-screen bg-[#0a1020] p-8 text-slate-100">Chargement du laboratoire...</main>}><CaptureContent searchParams={searchParams}/></Suspense>;}
