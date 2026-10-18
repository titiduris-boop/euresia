"use client";

import Link from "next/link";
import {useCallback,useEffect,useState} from "react";

type ConsentState={
 status:"invited"|"active"|"withdrawn"|"not_invited";
 invitedAt:string|null;consentedAt:string|null;
 note?:string;
};

export function PilotConsentV414(){
 const [info,setInfo]=useState<ConsentState|null>(null);
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState<string|null>(null);
 const reload=useCallback(async()=>{
  setLoading(true);setError(null);
  try{
   const response=await fetch("/api/v414-pilot/consent",{cache:"no-store"});
   if(!response.ok)throw new Error(response.status===401
    ?"Connecte-toi pour consulter ton invitation."
    :"Invitation indisponible dans cet environnement.");
   setInfo(await response.json() as ConsentState);
  }catch(e){setInfo(null);setError(e instanceof Error?e.message:"Accès impossible")}
  finally{setLoading(false)}
 },[]);
 useEffect(()=>{void reload()},[reload]);
 const act=async(action:"accept"|"withdraw")=>{
  setBusy(true);setError(null);
  try{
   const response=await fetch("/api/v414-pilot/consent",{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({action}),
   });
   if(!response.ok)throw new Error("Impossible de modifier ton choix. Réessaie.");
   const result=await response.json() as ConsentState;
   setInfo(previous=>({...previous,...result,invitedAt:previous?.invitedAt??null}));
  }catch(e){setError(e instanceof Error?e.message:"Modification impossible")}
  finally{setBusy(false)}
 };
 return <main className="min-h-screen bg-[#0b1020] p-5 text-white sm:p-10">
  <div className="mx-auto max-w-3xl space-y-6">
   <div className="flex items-center justify-between">
    <Link href="/jeu" className="text-sm text-violet-200 hover:underline">← Retour au jeu</Link>
    <span className="rounded-full border border-violet-400/25 px-3 py-1 text-xs text-violet-200">Laboratoire V4.14</span>
   </div>
   <h1 className="text-3xl font-semibold tracking-tight">Participer au test du scoring V4</h1>
   <p className="text-slate-300">
    Cette expérimentation permet de comparer, pour les prochaines missions jouées dans cette prévisualisation,
    les réponses vérifiées avec un nouveau score de maîtrise. Le score public V0.1, les XP et les classements
    continuent à fonctionner normalement.
   </p>
   <section className="rounded-2xl border border-white/10 bg-[#151e32] p-6">
    <h2 className="font-semibold">Ce que signifie accepter</h2>
    <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
     <li>Les futures réponses aux missions sont liées aux questions versionnées et utilisées pour calculer une estimation V4 expérimentale.</li>
     <li>Les statistiques collectives sont visibles seulement par les administrateurs du laboratoire.</li>
     <li>Tu peux retirer ton accord à tout moment : aucune nouvelle preuve V4 n&apos;est alors collectée, mais tes parties continuent sous V0.1.</li>
     <li>Les preuves déjà collectées restent conservées selon la politique de confidentialité du jeu ; retirer son accord n&apos;efface pas automatiquement l&apos;historique.</li>
    </ul>
   </section>
   <section className="rounded-2xl border border-violet-300/25 bg-violet-300/[.04] p-6">
    <h2 className="font-semibold">Ton invitation</h2>
    {loading&&<p role="status" className="mt-3 text-sm text-slate-300">Vérification de ton accès…</p>}
    {error&&<p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
    {!loading&&info?.status==="not_invited"&&
      <p className="mt-3 text-sm text-slate-300">Ce compte n&apos;a pas encore été invité. Demande à un administrateur de sélectionner ton pseudo.</p>}
    {!loading&&info?.status==="invited"&&<>
      <p className="mt-3 text-sm text-slate-300">Une invitation est disponible. Tu es libre d&apos;accepter ou de refuser sans perdre tes données de jeu.</p>
      <div className="mt-5 flex flex-wrap gap-3">
       <button disabled={busy} onClick={()=>void act("accept")} className="rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold hover:bg-violet-400 disabled:opacity-50">J&apos;accepte de participer</button>
       <button disabled={busy} onClick={()=>void act("withdraw")} className="rounded-xl border border-white/20 px-5 py-3 text-sm hover:bg-white/10 disabled:opacity-50">Je ne participe pas</button>
      </div>
    </>}
    {!loading&&info?.status==="active"&&<>
     <p className="mt-3 text-sm text-emerald-300">Participation activée pour les nouvelles missions de cette prévisualisation.</p>
     <div className="mt-5 flex flex-wrap gap-3">
      <Link href="/jeu" className="rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold hover:bg-violet-400">Commencer une mission</Link>
      <button disabled={busy} onClick={()=>void act("withdraw")} className="rounded-xl border border-white/20 px-5 py-3 text-sm hover:bg-white/10 disabled:opacity-50">Retirer mon accord</button>
     </div>
    </>}
    {!loading&&info?.status==="withdrawn"&&<>
     <p className="mt-3 text-sm text-slate-300">Ta participation est désactivée. Tu peux jouer normalement et réactiver le pilote si tu le souhaites.</p>
     <button disabled={busy} onClick={()=>void act("accept")} className="mt-5 rounded-xl border border-violet-400/40 px-5 py-3 text-sm hover:bg-violet-500/20 disabled:opacity-50">Réactiver ma participation</button>
    </>}
   </section>
   <p className="text-xs text-slate-500">Le moteur Candidate 4 n&apos;est ni calibré ni officiel. Les données collectées ne déclenchent aucune modification de l&apos;algorithme public.</p>
  </div>
 </main>;
}
