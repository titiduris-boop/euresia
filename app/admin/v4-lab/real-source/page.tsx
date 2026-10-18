import Link from "next/link";
import {Suspense} from "react";
import {loadRealMissionEvidenceV4103} from "@/lib/admin/scoring-v4103-real-source-loader";
export const metadata = {title:"Traçabilité des vraies missions V4.10.3 — Eurésia",
  robots:{index:false,follow:false}};
const pct=(n:number,d:number)=>d===0?"Non mesurable":
  (Math.round(n/d*1000)/10).toLocaleString("fr-FR",{maximumFractionDigits:1})+" %";
const format=(n:number)=>n.toLocaleString("fr-FR");

async function RealSourceContent() {
  const audit=await loadRealMissionEvidenceV4103();
  const cards=[
    {label:"Missions examinées",value:format(audit.examinedMissions),explanation:"Les 25 dernières missions terminées au maximum"},
    {label:"Réponses liées à une version",value:format(audit.pinnedVersionAnswers)+" / "+format(audit.recordedAnswers),explanation:pct(audit.pinnedVersionAnswers,audit.recordedAnswers)+" du périmètre"},
    {label:"Métadonnées concordantes",value:format(audit.verifiedMetadataAnswers)+" / "+format(audit.recordedAnswers),explanation:"Identité de question, connaissance, difficulté et format"},
    {label:"Présentations attestées",value:"0 / "+format(audit.recordedAnswers),explanation:"Aucune attestation de présentation historique disponible"},
  ];
  const checks=[
    {label:"Missions aux métadonnées complètes",count:audit.completeMetadataMissions},
    {label:"QCM dont les options du catalogue sont vérifiables",count:audit.qcmWithValidatedVersionOptions},
    {label:"QCM examinés",count:audit.qcmAnswers},
    {label:"Références de présentation enregistrées",count:audit.presentationReferences},
  ];
  const issues=[
    {label:"Version absente ou incohérente avec la mission",count:audit.issues.missingOrWrongRelease},
    {label:"Version de question non retrouvée ou divergente",count:audit.issues.missingOrMismatchedVersion},
    {label:"Étapes manquantes, inattendues ou répétées",count:audit.issues.missingOrUnexpectedSteps},
    {label:"Identifiants ou propriétaires contradictoires",count:audit.issues.ownerOrDuplicateConflicts},
    {label:"QCM sans options de catalogue fiables",count:audit.issues.qcmOptionMetadataMissing},
  ];
  return <main className="dark min-h-screen bg-[#0b1020] text-slate-100 [color-scheme:dark]">
    <div className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-8 sm:py-11">
      <header className="flex flex-wrap items-start justify-between gap-5 border-b border-white/10 pb-6">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Eurésia · Laboratoire V4.10.3</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Relier les réponses à leurs preuves.</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Vérification des dernières missions enregistrées : origine de chaque question, version, difficulté et options QCM. Administration uniquement, lecture seule.
          </p>
        </div>
        <nav aria-label="Navigation du laboratoire" className="flex flex-wrap gap-2 text-xs">
          <Link href="/admin/v4-lab/readiness" className="rounded-lg border border-white/20 px-3 py-2 hover:bg-white/10">← Préparation V4.10</Link>
          <Link href="/admin/v4-lab/history" className="rounded-lg border border-violet-400/30 bg-violet-400/10 px-3 py-2 text-violet-200 hover:bg-violet-400/20">Historique V4.9.4 ↗</Link>
        </nav>
      </header>
      <section role="status" className="rounded-2xl border border-amber-300/30 bg-amber-300/[.06] p-5">
        <p className="text-xs font-semibold uppercase tracking-[.16em] text-amber-200">Évaluation descriptive · aucun nouveau score activé</p>
        <h2 className="mt-2 text-xl font-semibold">Version retrouvée ≠ présentation prouvée.</h2>
        <p className="mt-2 max-w-4xl text-sm leading-relaxed text-slate-200">
          Le contenu stocké indique ce qui aurait dû être présenté. Il ne prouve pas que cette version et cet ordre d’options ont réellement été affichés au joueur.
          Aucun calcul de score V4, aucune variation historique et aucune écriture Supabase ne sont réalisés ici.
        </p>
      </section>
      <section aria-label="Synthèse des missions réelles" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(c=><div key={c.label} className="rounded-2xl border border-white/10 bg-[#141d32] p-5">
          <p className="text-xs text-slate-400">{c.label}</p>
          <p className="mt-3 text-2xl font-semibold tabular-nums sm:text-3xl">{c.value}</p>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">{c.explanation}</p>
        </div>)}
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-[#12192c] p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Contrôles de concordance</h2>
          <p className="mt-2 text-sm text-slate-400">Les contrôles portent sur les métadonnées actuellement enregistrées, et non sur le rendu historique.</p>
          <dl className="mt-5 space-y-3">
            {checks.map(c=><div key={c.label} className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <dt className="text-sm text-slate-300">{c.label}</dt>
              <dd className="shrink-0 text-sm font-semibold tabular-nums">{format(c.count)}</dd>
            </div>)}
          </dl>
        </section>
        <section className="rounded-2xl border border-white/10 bg-[#12192c] p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Incohérences ou preuves absentes</h2>
          <p className="mt-2 text-sm text-slate-400">Une requête tronquée ou en échec bloque le rapport au lieu d’être interprétée comme zéro.</p>
          <dl className="mt-5 space-y-3">
            {issues.map(c=><div key={c.label} className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <dt className="text-sm text-slate-300">{c.label}</dt>
              <dd className="shrink-0 text-sm font-semibold tabular-nums">{format(c.count)}</dd>
            </div>)}
          </dl>
        </section>
      </div>
      <section className="rounded-2xl border border-white/10 bg-[#12192c] p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[.16em] text-violet-300">Prochaine frontière : capture réelle</p>
        <h2 className="mt-2 text-xl font-semibold">Ce que l’intégration V4 doit encore garantir</h2>
        <div className="mt-4 grid gap-3 text-sm leading-relaxed text-slate-300 md:grid-cols-3">
          <div className="rounded-xl bg-white/[.04] p-4">
            <p className="font-semibold text-white">1. Présentation exacte</p>
            <p className="mt-2">Version, ordre et nombre de choix réellement montrés, enregistrés de manière immuable.</p>
          </div>
          <div className="rounded-xl bg-white/[.04] p-4">
            <p className="font-semibold text-white">2. Transaction indivisible</p>
            <p className="mt-2">Réponse canonique et preuve shadow persistées ensemble, sans double comptage et avec contrôle du propriétaire.</p>
          </div>
          <div className="rounded-xl bg-white/[.04] p-4">
            <p className="font-semibold text-white">3. Calibration indépendante</p>
            <p className="mt-2">Mesurer la justesse et la stabilité du nouveau modèle avant toute attribution d’un niveau V4.</p>
          </div>
        </div>
        <p className="mt-5 text-xs leading-relaxed text-slate-400">Périmètre : 25 dernières missions terminées au maximum. Pas de réponses privées, identifiants de joueurs ou événements XP envoyés au navigateur. Le scoring officiel V0.1 reste inchangé.</p>
      </section>
    </div>
  </main>;
}
export default function RealSourcePage(){
  return <Suspense fallback={<main className="dark min-h-screen bg-[#0b1020] p-8 text-sm text-slate-200" role="status">Vérification des métadonnées...</main>}>
    <RealSourceContent/>
  </Suspense>;
}
