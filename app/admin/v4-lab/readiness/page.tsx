import Link from "next/link";
import {Suspense} from "react";
import {loadScoringEvidenceReadinessV410} from "@/lib/admin/scoring-v410-evidence-loader";
import {assessScoringReadinessV410, V410_OBSERVED_EVIDENCE_2026_10_16} from "@/lib/learning/scoring-v410-release-gate";

export const metadata = {title: "Préparation du scoring V4.10 — Eurésia", robots: {index: false, follow: false}};

const percentage = (value: number | null): string => value === null ? "Non mesurable" : value.toLocaleString("fr-FR", {maximumFractionDigits: 1}) + " %";

async function ReadinessContent() {
  const audit = await loadScoringEvidenceReadinessV410();
  const decision = assessScoringReadinessV410(V410_OBSERVED_EVIDENCE_2026_10_16);
  const {counts} = audit;
  const tiles = [
    {label: "Réponses enregistrées", value: counts.totalAttempts.toLocaleString("fr-FR")},
    {label: "Missions terminées", value: counts.completedMissions.toLocaleString("fr-FR")},
    {label: "Réponses versionnées", value: counts.versionedAttempts.toLocaleString("fr-FR") + " / " + counts.totalAttempts.toLocaleString("fr-FR")},
    {label: "Présentations enregistrées", value: counts.persistedPresentations.toLocaleString("fr-FR") + " / " + counts.totalAttempts.toLocaleString("fr-FR")},
  ];
  return (
    <main className="dark min-h-screen bg-[#0b1020] text-slate-100 [color-scheme:dark]">
      <div className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-8 sm:py-11">
        <header className="flex flex-wrap items-start justify-between gap-5 border-b border-white/10 pb-6">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Eurésia · Préparation V4.10</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Les preuves avant les points.</h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">Audit agrégé des données enregistrées. Accès administrateur, lecture seule. Aucun changement de maîtrise, de niveau, de classement ou de XP.</p>
          </div>
          <nav className="flex flex-wrap gap-2 text-xs" aria-label="Navigation du laboratoire">
            <Link href="/admin/v4-lab/shadow" className="rounded-lg border border-violet-400/40 bg-violet-400/10 px-3 py-2 text-violet-100 hover:bg-violet-400/20">Shadow V4.12 ↗</Link>
            <Link href="/admin/v4-lab/scoring" className="rounded-lg border border-white/20 px-3 py-2 hover:bg-white/10">← Comparateur V4.9.3</Link>
            <Link href="/admin/v4-lab/real-source" className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-emerald-200 hover:bg-emerald-400/20">Missions réelles V4.10.3 ↗</Link>
            <Link href="/admin/v4-lab/readiness/recette" className="rounded-lg border border-violet-400/30 bg-violet-400/10 px-3 py-2 text-violet-200 hover:bg-violet-400/20">Recette authentifiée V4.10.12 ↗</Link>
            <Link href="/admin/v4-lab/history" className="rounded-lg border border-violet-400/30 bg-violet-400/10 px-3 py-2 text-violet-200 hover:bg-violet-400/20">Historique V4.9.4 ↗</Link>
          </nav>
        </header>
        <section className="rounded-2xl border border-amber-300/30 bg-amber-300/[.06] p-5" role="status">
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-amber-200">Activation interdite</p>
          <h2 className="mt-2 text-xl font-semibold">Le nouveau score reste expérimental.</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-200">La sérialisation PostgreSQL a été testée sur une base isolée. La calibration, les preuves immuables de chaque question et le raccordement atomique au jeu réel ne sont pas validés. Le moteur V0.1 reste officiel.</p>
          <p className="mt-3 text-xs text-amber-100">{decision.reasons.length} critères de mise en service non satisfaits dans le dossier de validation. Ce nombre ne se déduit pas des volumes affichés.</p>
        </section>
        <section aria-label="Volumes observés" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map(tile => <div key={tile.label} className="rounded-2xl border border-white/10 bg-[#141d32] p-5">
            <p className="text-xs text-slate-400">{tile.label}</p>
            <p className="mt-3 text-2xl font-semibold tabular-nums sm:text-3xl">{tile.value}</p>
          </div>)}
        </section>
        <section className="grid gap-4 lg:grid-cols-2" aria-label="Couverture de la preuve">
          <article className="space-y-4 rounded-2xl border border-white/10 bg-[#12192c] p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Versions et traçabilité</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/[.05] p-4"><p className="text-xs text-slate-400">Versionnées, toutes réponses</p><p className="mt-2 text-xl font-semibold">{percentage(audit.versionCoveragePercent)}</p></div>
              <div className="rounded-xl bg-white/[.05] p-4"><p className="text-xs text-slate-400">Versionnées, missions</p><p className="mt-2 text-xl font-semibold">{percentage(audit.missionVersionCoveragePercent)}</p></div>
              <div className="col-span-2 rounded-xl bg-white/[.05] p-4"><p className="text-xs text-slate-400">Présentation immuable enregistrée</p><p className="mt-2 text-xl font-semibold">{percentage(audit.persistedPresentationPercent)}</p><p className="mt-2 text-xs text-slate-400">Un identifiant seul ne démontre ni les choix proposés ni leur ordre.</p></div>
            </div>
          </article>
          <article className="space-y-4 rounded-2xl border border-white/10 bg-[#12192c] p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Diversité des formats</h2>
            <dl className="space-y-3 text-sm">
              {[
                {label: "QCM", value: counts.qcmAttempts},
                {label: "Vrai / faux", value: counts.trueFalseAttempts},
                {label: "Réponse libre", value: counts.shortAnswerAttempts},
              ].map(item => <div key={item.label} className="flex items-center justify-between border-b border-white/10 pb-3"><dt className="text-slate-300">{item.label}</dt><dd className="font-semibold tabular-nums">{item.value.toLocaleString("fr-FR")}</dd></div>)}
            </dl>
            <p className="text-xs leading-relaxed text-slate-400">Cette répartition ne permet pas de comparer les réussites sans tenir compte des joueurs, des niveaux et des versions des questions.</p>
          </article>
        </section>
        <section className="rounded-2xl border border-white/10 bg-[#12192c] p-5 sm:p-6" aria-label="Limites de validation">
          <h2 className="text-lg font-semibold">Ce qui manque avant le mode shadow</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
            {audit.limitations.map(limit => <li key={limit}>{limit}</li>)}
            <li>Vérifier la capture atomique des futures réponses dans le vrai flux de jeu, ainsi que sa sécurité sur une base isolée.</li>
            <li>Constituer une cohorte de validation indépendante avant de décider du prochain score officiel.</li>
          </ul>
          <p className="mt-5 text-xs text-slate-500">Les agrégats sont lus au chargement sans données personnelles ni réponses privées transmises au navigateur.</p>
        </section>
      </div>
    </main>
  );
}

export default function ScoringReadinessPage() {
  return <Suspense fallback={<main className="dark min-h-screen bg-[#0b1020] p-8 text-sm text-slate-200" role="status">Chargement de la vérification du scoring...</main>}>
    <ReadinessContent />
  </Suspense>;
}
