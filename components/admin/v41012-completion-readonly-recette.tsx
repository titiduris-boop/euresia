"use client";

import {useState} from "react";
import {HandoffAuditV41013} from "@/components/admin/v41013-handoff-audit";

type OwnRun = Readonly<{id:string; startedAt:string | null}>;
type Counts = {
  version: string;
  status: string;
  expectedInteractionCount: number;
  distinctAnsweredInteractions: number;
  attemptRecordsObserved: number;
  duplicateAttemptRecords: number;
  observedPrefixConsistent: boolean;
  officialCompletionPerformed: boolean;
  shadowCompletionAuthorized: boolean;
  shadowTransactionProofChecked: boolean;
  browserDisplayAttested: boolean;
  scoringEnabled: boolean;
  databaseWritePerformed: boolean;
  sourceIsTransactionalSnapshot: boolean;
};
type Result = {kind:"observed"; observation:Counts} | {kind:"error"; message:string} | null;

function localDate(value: string | null):string {
  if(!value || !Number.isFinite(Date.parse(value)))return "Date inconnue";
  return new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Paris"}).format(new Date(value));
}
const statusLabels:Record<string,string>={
  source_answers_observed:"Toutes les réponses apparaissent dans le parcours enregistré",
  partial_source_answers:"Mission commencée : seules certaines réponses sont enregistrées",
  no_answers_recorded:"Mission commencée : aucune réponse encore enregistrée",
};

export function CompletionReadOnlyRecetteV41012({runs}:{runs:readonly OwnRun[]}) {
  const [selected,setSelected]=useState(runs[0]?.id??"");
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState<Result>(null);

  async function inspect() {
    const chosen=runs.find(run=>run.id===selected);
    if(!chosen || busy)return;
    setBusy(true);
    setResult(null);
    try {
      const response=await fetch("/api/mission-runs/complete",{
        method:"POST",
        credentials:"same-origin",
        cache:"no-store",
        headers:{"Content-Type":"application/json","Cache-Control":"no-store"},
        body:JSON.stringify({missionRunId:chosen.id,v41011ReadOnlyPreview:true}),
      });
      const payload:unknown=await response.json();
      if(!payload || typeof payload!=="object" ||
         response.status!==409 ||
         !("code" in payload) ||
         payload.code!=="V41011_SHADOW_COMPLETION_NOT_ATTESTED" ||
         !("v41011ReadOnlyPreview" in payload)) {
        setResult({kind:"error",message:response.status===404?
          "Précontrôle indisponible pour cette mission (droits, version ou état non compatible).":
          response.status===401?"Session expirée : reconnectez-vous en administrateur.":
          "Résultat inattendu : aucune validation V4 n'est retenue."});
        return;
      }
      const observation=payload.v41011ReadOnlyPreview as Counts;
      if(!observation || observation.version!=="v41011-authenticated-completion-observation-v1" ||
         !Number.isSafeInteger(observation.expectedInteractionCount) ||
         !Number.isSafeInteger(observation.distinctAnsweredInteractions) ||
         !Number.isSafeInteger(observation.attemptRecordsObserved) ||
         !Number.isSafeInteger(observation.duplicateAttemptRecords) ||
         !["source_answers_observed","partial_source_answers","no_answers_recorded"].includes(observation.status) ||
         observation.observedPrefixConsistent!==true ||
         observation.officialCompletionPerformed!==false ||
         observation.shadowCompletionAuthorized!==false ||
         observation.shadowTransactionProofChecked!==false ||
         observation.browserDisplayAttested!==false ||
         observation.scoringEnabled!==false ||
         observation.databaseWritePerformed!==false ||
         observation.sourceIsTransactionalSnapshot!==false) {
        setResult({kind:"error",message:"Les invariants de sécurité ne sont pas tous attestés. Recette refusée."});
        return;
      }
      setResult({kind:"observed",observation});
    } catch {
      setResult({kind:"error",message:"Impossible de joindre l'API de prévisualisation. Aucun résultat validé."});
    } finally {
      setBusy(false);
    }
  }

  return <section className="space-y-5 rounded-2xl border border-white/10 bg-[#151d32] p-5 sm:p-6" aria-label="Recette de mission en lecture seule">
    <h2 className="text-lg font-semibold">Mission en cours du compte administrateur</h2>
    {runs.length===0 ? <p className="text-sm leading-relaxed text-slate-300">
      Aucune mission en cours pour ce compte. Pour essayer le précontrôle, ouvrez une mission avec un compte de test administrateur dans la prévisualisation, répondez à une question, puis revenez ici sans finaliser la mission.
    </p> : <>
      <label htmlFor="v41012-run" className="block text-sm text-slate-300">Choisir une mission en cours</label>
      <select id="v41012-run" className="w-full rounded-xl border border-white/20 bg-[#0c1425] px-4 py-3 text-sm text-white" value={selected}
        onChange={event=>{setSelected(event.target.value);setResult(null);}} disabled={busy}>
        {runs.map((run,i)=><option key={run.id} value={run.id}>Mission {i+1} · commencée le {localDate(run.startedAt)}</option>)}
      </select>
      <button type="button" onClick={inspect} disabled={busy}
        className="rounded-xl border border-violet-300/30 bg-violet-300/15 px-5 py-3 text-sm font-semibold text-violet-100 hover:bg-violet-300/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 disabled:opacity-50">
        {busy?"Vérification en cours…":"Inspecter sans terminer la mission"}
      </button>
      <p className="text-xs leading-relaxed text-slate-400">Cette action appelle uniquement le précontrôle avec l&apos;option de lecture seule. Elle ne corrige aucune réponse et n&apos;attribue aucun point.</p>
    </>}
    {result?.kind==="error"&&<p role="alert" className="rounded-xl border border-amber-300/30 p-4 text-sm text-amber-100">{result.message}</p>}
    {result?.kind==="observed"&&<div role="status" className="space-y-4 rounded-xl border border-violet-300/25 bg-violet-300/[.05] p-4">
      <div><p className="text-xs font-semibold uppercase tracking-wider text-violet-200">Observation authentifiée — refus V4 attendu</p>
      <p className="mt-2 text-base font-semibold">{statusLabels[result.observation.status]}</p></div>
      <div className="grid gap-3 sm:grid-cols-4 text-sm">
        {[
          ["Étapes attendues",result.observation.expectedInteractionCount],
          ["Étapes répondues",result.observation.distinctAnsweredInteractions],
          ["Enregistrements",result.observation.attemptRecordsObserved],
          ["Doublons observés",result.observation.duplicateAttemptRecords],
        ].map(([label,value])=><div key={label} className="rounded-lg bg-white/[.05] p-3"><p className="text-xs text-slate-400">{label}</p><p className="mt-1 text-xl font-semibold tabular-nums">{value}</p></div>)}
      </div>
      <p className="text-sm text-slate-300">Le chemin authentifié a bien renvoyé les comptes en lecture seule. La preuve transactionnelle du nouveau moteur n&apos;est pas vérifiée : la clôture shadow est refusée. Le score officiel reste inchangé.</p>
    </div>}
    {runs.some(run=>run.id===selected) && <HandoffAuditV41013 key={selected} missionRunId={selected}/>}
  </section>;
}
