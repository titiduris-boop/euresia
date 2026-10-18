import Link from "next/link";
import { BookOpen, LockKeyhole } from "lucide-react";
import { MissionCompletionPreviewV4 } from "@/components/admin/mission-completion-preview-v4";
import { loadMissionLabV48, type MissionLabKnowledgeV48, type MissionLabV48 } from "@/lib/admin/mission-lab-v4";

const date = (value: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Paris" }).format(new Date(value));
const reasons = { due: "Révision à échéance", fragile: "Acquis à consolider", uncertain: "Confiance à renforcer" };
const states: Record<string, string> = { learning: "En apprentissage", fragile: "Fragile", mastered: "Maîtrisée" };
const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c101b]";

function KnowledgeCard({ item }: { item: MissionLabKnowledgeV48 }) {
  const low = item.mastery === null || item.confidence === null || item.confidence < .35;
  return <article className="min-w-0 space-y-3 rounded-2xl border border-white/10 bg-[#111726] p-4 [overflow-wrap:anywhere]">
    <div><p className="text-[11px] text-violet-300">{item.domain} · État actuel</p><h3 className="mt-1 text-sm font-semibold text-white">{item.title}</h3></div>
    <div className="rounded-xl border border-white/[0.07] bg-[#0d1321] p-3">
      <p className="text-[11px] text-slate-400">Maîtrise courante · modèle existant</p>
      <p className="mt-1 text-lg font-semibold">{low ? "Estimation en cours" : `${Math.round(item.mastery! * 100)} %`}</p>
      <p className="mt-2 text-xs text-slate-400">Confiance enregistrée : {item.confidence === null ? "indisponible" : `${Math.round(item.confidence * 100)} %`}</p>
      <p className="mt-1 text-[11px] text-slate-500">{item.currentState ? states[item.currentState] ?? "État non reconnu" : "État courant indisponible"}</p>
    </div>
    <p className="text-[11px] leading-5 text-slate-400">Difficultés enregistrées lors des réponses : {item.recordedDifficulties.length ? item.recordedDifficulties.join(" · ") : "indisponibles"}. Elles ne sont pas recalculées.</p>
    {item.recommendation && <p className="rounded-lg border border-violet-300/10 bg-violet-300/[0.04] p-2.5 text-xs leading-5 text-violet-200">{reasons[item.recommendation]} · recommandation expérimentale, fondée sur l’état courant.</p>}
    {item.explanation ? <details className="border-t border-white/[0.07] pt-3"><summary className={`cursor-pointer rounded-sm text-xs text-slate-300 ${focus}`}><BookOpen aria-hidden="true" className="mr-1 inline size-3.5" />Explication éditoriale actuelle</summary><p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-slate-300">{item.explanation}</p></details> : <p className="text-[11px] text-slate-500">Explication éditoriale indisponible.</p>}
  </article>;
}

// Kept separate from the loader so that error/empty/incomplete views are testable without credentials.
export function RealMissionLabViewV48({ data }: { data: MissionLabV48 }) {
  const selected = data.selected;
  return <section aria-labelledby="real-missions-title" className="space-y-5">
    <div className="rounded-xl border border-violet-300/15 bg-violet-300/[0.04] p-4">
      <h2 id="real-missions-title" className="flex items-center gap-2 text-sm font-semibold"><LockKeyhole aria-hidden="true" className="size-4 text-violet-300" />Missions réelles — lecture seule</h2>
      <p className="mt-2 text-xs leading-6 text-slate-400">Résultats enregistrés, maîtrise actuelle et recommandations V4 expérimentales. Aucun score, XP, état de mission ou événement de récompense n’est modifié.</p>
    </div>
    {data.status === "error" && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/5 p-4 text-sm text-rose-200">{data.message} <a href="/admin/v4-lab/mission?mode=real" className={`rounded-sm underline ${focus}`}>Réessayer</a></p>}
    {data.status === "empty" && <p role="status" className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Aucune mission terminée disponible.</p>}
    {data.status === "invalid" && <p role="alert" className="rounded-xl border border-amber-300/20 bg-amber-300/5 p-4 text-sm text-amber-200">{data.message} <Link href="/admin/v4-lab/mission?mode=real" className={`rounded-sm underline ${focus}`}>Revenir à la liste</Link></p>}
    {data.runs.length > 0 && <details open className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <summary className={`cursor-pointer rounded-sm text-sm font-medium ${focus}`}>Choisir une mission · {data.runs.length} dernières missions terminées</summary>
      <form action="/admin/v4-lab/mission" method="get" className="mt-3 flex flex-wrap items-end gap-2">
        <input type="hidden" name="mode" value="real" />
        <label className="min-w-0 flex-1 text-xs text-slate-400">Mission terminée
          <select name="run" defaultValue={selected?.summary.id ?? data.runs[0].id} className={`mt-1 min-h-11 w-full min-w-0 rounded-lg border border-white/10 bg-[#141b2b] px-3 text-xs text-slate-200 ${focus}`}>
            {data.runs.map(r => <option key={r.id} value={r.id}>{date(r.completedAt)} · {r.title} · {r.player}</option>)}
          </select>
        </label>
        <button type="submit" className={`min-h-11 rounded-lg border border-violet-300/20 bg-violet-400/10 px-4 text-xs font-medium text-violet-200 hover:bg-violet-400/20 ${focus}`}>Examiner</button>
      </form>
      <ul aria-label="Missions terminées récentes" className="mt-3 max-h-64 space-y-1 overflow-y-auto pr-1">
        {data.runs.map(r => <li key={r.id}><Link href={`/admin/v4-lab/mission?mode=real&run=${r.id}`} aria-current={selected?.summary.id === r.id ? "true" : undefined} className={`flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg border p-2.5 text-xs [overflow-wrap:anywhere] ${selected?.summary.id === r.id ? "border-violet-300/20 bg-violet-300/[0.06]" : "border-transparent hover:bg-white/5"} ${focus}`}>
          <span className="min-w-0 flex-1"><span className="block font-medium text-slate-200">{r.title}</span><span className="mt-1 block text-[11px] text-slate-400">{r.domain} · {r.player} · {date(r.completedAt)}</span></span>
          <span className="shrink-0 tabular-nums text-violet-200">{r.correct} / {r.total}</span>
        </Link></li>)}
      </ul>
    </details>}
    {selected && <>
      <div className="space-y-2">
        <p className="text-sm text-slate-300">{selected.summary.player} · Mission terminée le {date(selected.summary.completedAt)}</p>
        {selected.description && <p className="text-xs leading-6 text-slate-400 [overflow-wrap:anywhere]">{selected.description}</p>}
        <p className="text-xs leading-6 text-amber-200/90">Maîtrise actuelle estimée au {date(selected.observedAt)}. Évolution non reconstituable : aucun instantané avant/après V4 fiable n’est disponible pour cette mission.</p>
        <p className="text-[11px] leading-5 text-slate-400">Estimation V4 limitée aux {selected.evidenceCount} connaissances exploitables associées à cette mission, pas au domaine entier. Maîtrise et confiance par connaissance : modèle courant ; fiabilité du score / 1000 : modèle candidat V4. Ce ne sont pas des probabilités étalonnées.</p>
      </div>
      {selected.warnings.length > 0 && <ul aria-label="Limites des données" className="space-y-1 rounded-xl border border-amber-300/15 bg-amber-300/[0.03] p-3 text-[11px] leading-5 text-amber-100/80">{selected.warnings.map(w => <li key={w}>{w}</li>)}</ul>}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        <MissionCompletionPreviewV4 currentState previewId={selected.summary.id} domainSlug={selected.domainSlug}
          mission={{ name: selected.summary.title, domain: selected.summary.domain, level: null, correct: selected.summary.correct, total: selected.summary.total, xp: selected.xp, review: "" }}
          masteryScore={selected.masteryScore} reliability={selected.reliability} lowReliability={selected.masteryScore === null || selected.reliability < .35} feedback={selected.feedback} />
        {selected.knowledge.map(item => <KnowledgeCard key={item.id} item={item} />)}
      </div>
      {selected.attemptsCount === 0 && <p role="status" className="text-sm text-slate-400">Aucune connaissance associée ne peut être résolue sans tentative.</p>}
    </>}
  </section>;
}

export async function RealMissionLabV48({ requestedRun }: { requestedRun?: string }) {
  return <RealMissionLabViewV48 data={await loadMissionLabV48(requestedRun)} />;
}
