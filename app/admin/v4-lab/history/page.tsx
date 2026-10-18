import Link from "next/link";
import {Suspense} from "react";
import {loadAdminHistoryV494} from "@/lib/admin/scoring-history-loader-v4-9-4";

export const metadata = {title: "Traçabilité V4.9.4 — Eurésia", robots: {index: false, follow: false}};

type PageProps = {searchParams: Promise<{run?: string}>};

function dateFr(value: string | null) {
  if (!value || !Number.isFinite(Date.parse(value))) return "Date inconnue";
  return new Intl.DateTimeFormat("fr-FR", {dateStyle: "short", timeStyle: "short", timeZone: "Europe/Paris"}).format(new Date(value));
}

function statusLabel(status: string) {
  if (status === "post_recorded") return "État après enregistré";
  if (status === "post_incomplete") return "Enregistrement incomplet";
  if (status === "integrity_error") return "Intégrité non confirmée";
  return "État indisponible";
}

async function HistoryContent({searchParams}: PageProps) {
  const data = await loadAdminHistoryV494();
  const {run: requestedId} = await searchParams;
  const selected = data.missions.find(run => run.id === requestedId) ?? data.missions[0];
  const result = selected?.inspection;
  const safelyRecorded = result?.status === "post_recorded" || result?.status === "post_incomplete";
  return (
    <main className="dark min-h-screen bg-[#0b1020] text-slate-100 [color-scheme:dark]">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-7 sm:py-10">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Eurésia · Laboratoire V4.9.4</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">D’où vient le score ?</h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">Inspection des enregistrements historiques V0.1 après mission. Accès administrateur, lecture seule, aucune modification du niveau ou des XP.</p>
          </div>
          <nav aria-label="Navigation du laboratoire" className="flex flex-wrap gap-2 text-xs">
            <Link href="/admin/v4-lab/scoring" className="rounded-lg border border-white/20 px-3 py-2 hover:bg-white/10">← Comparateur V4.9.3</Link>
            <Link href="/admin/v4-lab/mission?mode=real" className="rounded-lg border border-violet-400/30 bg-violet-400/10 px-3 py-2 text-violet-200 hover:bg-violet-400/20">Missions réelles V4.8 ↗</Link>
          </nav>
        </header>

        <section className="rounded-2xl border border-amber-300/25 bg-amber-300/[.05] p-4 text-sm leading-relaxed text-amber-100" aria-label="Limite historique">
          <strong>Limite de preuve :</strong> un enregistrement associé à une mission décrit le calcul après cet événement. Il ne prouve pas à lui seul l’état juste avant. Les différences V4 historiques et les deltas avant/après restent donc <strong>non reconstituables</strong> pour les missions antérieures.
        </section>

        <section aria-label="Couverture des enregistrements" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {label: "Missions examinées", value: data.summary.inspected},
            {label: "Après enregistrés", value: data.summary.postRecorded},
            {label: "Absents ou incomplets", value: data.summary.missing + data.summary.postIncomplete},
            {label: "Paires avant/après attestées", value: data.summary.verifiedBeforeAfter},
          ].map(metric => (
            <div key={metric.label} className="rounded-xl border border-white/10 bg-[#151d32] p-4">
              <p className="text-xs text-slate-400">{metric.label}</p>
              <p className="mt-2 text-3xl font-semibold tabular-nums">{metric.value}</p>
            </div>
          ))}
        </section>

        {data.summary.integrityErrors > 0 && <p role="alert" className="rounded-xl border border-rose-400/30 p-3 text-sm text-rose-200">{data.summary.integrityErrors} mission(s) comportent des enregistrements incohérents. Aucun score de ces missions n’est affiché.</p>}

        {selected ? (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.6fr)]">
            <section aria-label="Sélection de mission" className="rounded-2xl border border-white/10 bg-[#12192c] p-4">
              <h2 className="text-base font-semibold">25 dernières missions terminées</h2>
              <p className="mt-1 text-xs text-slate-400">Choisir une mission pour consulter ses preuves enregistrées.</p>
              <div className="mt-4 max-h-[520px] space-y-2 overflow-y-auto pr-1">
                {data.missions.map(run => (
                  <Link key={run.id} href={`/admin/v4-lab/history?run=${encodeURIComponent(run.id)}`}
                    aria-current={selected.id === run.id ? "page" : undefined}
                    className={`block rounded-xl border p-3 transition-colors ${selected.id === run.id ? "border-violet-400/70 bg-violet-400/10" : "border-white/10 bg-white/[.025] hover:border-white/25"}`}>
                    <span className="block text-sm font-medium">{run.title}</span>
                    <span className="mt-1 block text-xs text-slate-400">{dateFr(run.completedAt)} · {run.correctAnswers}/{run.totalAnswers} bonnes réponses</span>
                    <span className="mt-1 block text-xs text-violet-200">{statusLabel(run.inspection.status)}</span>
                  </Link>
                ))}
              </div>
            </section>

            <section aria-label="Détails du snapshot" className="space-y-4 rounded-2xl border border-white/10 bg-[#12192c] p-4 sm:p-6">
              <div className="border-b border-white/10 pb-4">
                <p className="text-xs uppercase tracking-widest text-violet-300">Mission examinée</p>
                <h2 className="mt-2 text-xl font-semibold">{selected.title}</h2>
                <p className="mt-2 text-sm text-slate-400">Terminée le {dateFr(selected.completedAt)} · Catalogue {selected.contentReleaseId}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#0c1425] p-4">
                  <p className="text-xs text-slate-400">État AVANT</p>
                  <p className="mt-3 text-xl font-semibold">Non enregistré</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">Aucune photographie attestée au début de cette mission.</p>
                </div>
                <div className="rounded-xl border border-violet-400/20 bg-violet-400/[.06] p-4">
                  <p className="text-xs text-violet-200">État APRÈS · {result?.modelVersion ?? "inconnu"}</p>
                  <p className="mt-2 text-3xl font-semibold tabular-nums">
                    {safelyRecorded && result?.globalAfter ? result.globalAfter.rating.toFixed(1) : "Indisponible"}
                    {safelyRecorded && result?.globalAfter && <span className="ml-1 text-xs font-normal text-slate-400">/1000</span>}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{statusLabel(result?.status ?? "missing")}. Indice de confiance interne, non calibré.</p>
                </div>
              </div>
              <div className="rounded-xl border border-amber-300/20 bg-amber-300/[.04] p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-amber-200">Évolution historique V4</p>
                <p className="mt-2 text-lg font-semibold">Non reconstituable</p>
                <p className="mt-2 text-sm text-slate-300">La présence d’un score précédent dans un autre événement ne prouve pas un état immédiatement avant cette mission.</p>
              </div>

              {safelyRecorded && result && result.domainsAfter.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold">États V0.1 enregistrés par domaine</h3>
                  <div className="overflow-x-auto rounded-xl border border-white/10">
                    <table className="min-w-full text-left text-sm">
                      <thead className="bg-white/[.05] text-xs text-slate-300"><tr><th scope="col" className="px-3 py-3">Domaine</th><th scope="col" className="px-3 py-3 text-right">Score /1000</th><th scope="col" className="px-3 py-3 text-right">Indice interne</th><th scope="col" className="px-3 py-3 text-right">Notions</th></tr></thead>
                      <tbody className="divide-y divide-white/10">
                        {result.domainsAfter.map(domain => (
                          <tr key={domain.domainId}>
                            <td className="px-3 py-3">{data.domainNames?.[domain.domainId ?? ""] ?? "Domaine"}</td>
                            <td className="px-3 py-3 text-right tabular-nums">{domain.rating.toFixed(1)}</td>
                            <td className="px-3 py-3 text-right tabular-nums">{Math.round(domain.confidenceIndex * 100)} %</td>
                            <td className="px-3 py-3 text-right tabular-nums">{domain.evidenceCount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              <p className="border-t border-white/10 pt-4 text-xs leading-relaxed text-slate-400">Source : historique V0.1 du même identifiant de mission et du même joueur, uniquement après clôture. Ce laboratoire ne lit ni réponses privées ni événements XP. Aucune mutation de la base.</p>
            </section>
          </div>
        ) : (
          <p className="rounded-2xl border border-white/10 bg-[#12192c] p-6 text-sm text-slate-300">Aucune mission terminée à inspecter.</p>
        )}
      </div>
    </main>
  );
}

export default function Page({searchParams}: PageProps) {
  return <Suspense fallback={<main className="min-h-screen bg-[#0b1020] p-8 text-slate-100">Chargement des preuves historiques…</main>}>
    <HistoryContent searchParams={searchParams}/>
  </Suspense>;
}
