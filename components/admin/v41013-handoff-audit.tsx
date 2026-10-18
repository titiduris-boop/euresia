"use client";
import {useState} from "react";

type Code =
 | "SEPARATE_DATABASES" | "NO_ATOMIC_CANONICAL_AND_SHADOW_WRITE"
 | "NO_PERSISTED_MISSION_PUBLIC_PROOF" | "NO_CAUSAL_SNAPSHOTS"
 | "CALIBRATION_UNVERIFIED" | "INCOMPLETE_CATALOGUE_RELEASE"
 | "UNVERSIONED_ATTEMPTS" | "ATTEMPT_RELEASE_MISMATCH"
 | "ATTEMPT_STEP_MISMATCH" | "DUPLICATE_CANONICAL_STEP" | "NON_PREFIX_ATTEMPTS";
type Audit = {
 version:string; mode:string;
 expectedQuestionSteps:number; observedAnsweredSteps:number; canonicalAttemptRows:number;
 versionedAttemptRows:number; referencedPresentations:number;
 catalogueDistinctInteractions:number; catalogueVerifiedInteractions:number;
 blockerCodes:Code[];
 browserDisplayAttested:boolean; transactionProofAttested:boolean;
 causalBeforeAfterAttested:boolean; atomicSameDatabaseHandoffAvailable:boolean;
 sourceIsSingleTransactionalSnapshot:boolean; shadowWriteAuthorized:boolean;
 scoringEnabled:boolean; officialCompletionPerformed:boolean; databaseWritePerformed:boolean;
};
const messages:Record<Code,string>={
 SEPARATE_DATABASES:"Le SI officiel et le laboratoire V4 utilisent deux bases distinctes.",
 NO_ATOMIC_CANONICAL_AND_SHADOW_WRITE:"Les deux écritures ne sont pas encore dans une même transaction.",
 NO_PERSISTED_MISSION_PUBLIC_PROOF:"La preuve immuable du contenu présenté pendant une mission manque.",
 NO_CAUSAL_SNAPSHOTS:"Les états avant/après attribuables à la mission ne sont pas attestés.",
 CALIBRATION_UNVERIFIED:"La calibration du nouveau score reste à valider indépendamment.",
 INCOMPLETE_CATALOGUE_RELEASE:"Certaines questions ne sont pas retrouvées dans la version du catalogue.",
 UNVERSIONED_ATTEMPTS:"Certaines réponses n'ont pas de version de contenu enregistrée.",
 ATTEMPT_RELEASE_MISMATCH:"Des réponses ne correspondent pas à la version de la mission.",
 ATTEMPT_STEP_MISMATCH:"Des réponses ne correspondent pas aux étapes de la mission.",
 DUPLICATE_CANONICAL_STEP:"Plusieurs réponses sont enregistrées sur une même étape.",
 NON_PREFIX_ATTEMPTS:"Une réponse apparaît après une étape non répondue.",
};
const validCodes=new Set<string>(Object.keys(messages));
function isAudit(value:unknown):value is Audit {
 if(!value || typeof value!=="object")return false;
 const x=value as Audit;
 const metrics=[
  x.expectedQuestionSteps,x.observedAnsweredSteps,x.canonicalAttemptRows,
  x.versionedAttemptRows,x.referencedPresentations,
  x.catalogueDistinctInteractions,x.catalogueVerifiedInteractions,
 ];
 return x.version==="v41013-source-handoff-readiness-v1" && x.mode==="blocked" &&
   metrics.every(v=>Number.isSafeInteger(v) && v>=0) &&
   Array.isArray(x.blockerCodes) && x.blockerCodes.length>=5 &&
   x.blockerCodes.every(c=>validCodes.has(c)) &&
   x.blockerCodes.includes("SEPARATE_DATABASES") &&
   x.blockerCodes.includes("NO_ATOMIC_CANONICAL_AND_SHADOW_WRITE") &&
   x.browserDisplayAttested===false && x.transactionProofAttested===false &&
   x.causalBeforeAfterAttested===false && x.atomicSameDatabaseHandoffAvailable===false &&
   x.sourceIsSingleTransactionalSnapshot===false && x.shadowWriteAuthorized===false &&
   x.scoringEnabled===false && x.officialCompletionPerformed===false &&
   x.databaseWritePerformed===false;
}
export function HandoffAuditV41013({missionRunId}:{missionRunId:string}) {
 const [busy,setBusy]=useState(false);
 const [audit,setAudit]=useState<Audit|null>(null);
 const [error,setError]=useState<string|null>(null);
 async function inspect(){
   if(!missionRunId || busy)return;
   setBusy(true);setError(null);setAudit(null);
   try{
     const response=await fetch("/api/admin/v41013-audit",{
       method:"POST",credentials:"same-origin",cache:"no-store",
       headers:{"Content-Type":"application/json"},
       body:JSON.stringify({missionRunId}),
     });
     const payload:unknown=await response.json();
     const parsed=(payload && typeof payload==="object" && "audit" in payload)
       ? payload.audit : undefined;
     if(!response.ok || !isAudit(parsed))throw new Error("Invalid source audit");
     setAudit(parsed);
   }catch{
     setError("Audit indisponible. Aucun raccordement V4 n'est autorisé.");
   }finally{setBusy(false);}
 }
 const tiles: readonly (readonly [string,string])[] = audit?[
   ["Étapes attendues",String(audit.expectedQuestionSteps)],
   ["Étapes répondues",String(audit.observedAnsweredSteps)],
   ["Réponses versionnées",String(audit.versionedAttemptRows)+"/"+String(audit.canonicalAttemptRows)],
   ["Références de présentation",String(audit.referencedPresentations)+"/"+String(audit.canonicalAttemptRows)],
   ["Questions du catalogue",String(audit.catalogueVerifiedInteractions)+"/"+String(audit.catalogueDistinctInteractions)],
 ]:[];
 return <div className="mt-5 space-y-4 border-t border-white/10 pt-5">
   <div>
     <p className="text-xs font-semibold uppercase tracking-widest text-violet-300">V4.10.13 · Raccordement transactionnel</p>
     <h3 className="mt-2 text-lg font-semibold">Auditer les preuves manquantes</h3>
     <p className="mt-2 text-sm leading-relaxed text-slate-300">La lecture porte uniquement sur les métadonnées enregistrées de cette mission. Aucune réponse privée, aucun XP ou score n&apos;est lu ou modifié.</p>
   </div>
   <button type="button" disabled={busy} onClick={inspect}
     className="rounded-xl border border-violet-300/30 bg-violet-300/15 px-5 py-3 text-sm font-semibold text-violet-100 hover:bg-violet-300/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 disabled:opacity-50">
     {busy?"Audit en cours…":"Auditer le raccordement V4.10.13"}
   </button>
   {error && <p role="alert" className="rounded-xl border border-amber-400/25 p-4 text-sm text-amber-100">{error}</p>}
   {audit && <div className="space-y-4 rounded-xl border border-amber-400/25 bg-amber-400/[.05] p-4">
     <p className="font-semibold text-amber-100">Activation V4 refusée : voici ce qui manque</p>
     <div className="grid gap-3 sm:grid-cols-3">
       {tiles.map(([label,value])=><div key={label} className="rounded-lg bg-white/[.05] p-3">
         <p className="text-xs text-slate-400">{label}</p>
         <p className="mt-2 text-xl font-semibold tabular-nums">{value}</p>
       </div>)}
     </div>
     <p className="text-xs leading-relaxed text-slate-300">Une référence de présentation n&apos;atteste pas l&apos;affichage dans le navigateur. Les lectures de cet audit ne forment pas une photographie transactionnelle unique.</p>
     <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
       {audit.blockerCodes.map(code=><li key={code}>{messages[code]}</li>)}
     </ul>
     <p className="text-xs font-semibold text-amber-100">Aucune écriture shadow, aucune clôture, aucun changement des XP ou des classements.</p>
   </div>}
 </div>;
}
