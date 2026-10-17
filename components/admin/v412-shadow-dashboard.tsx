"use client";

import Link from "next/link";
import {useCallback,useEffect,useState} from "react";

type ShadowDomain={
 domainId:string;displayName?:string;masteryScore:number;reliability:number;
 distinctKnowledge:number;scoredAnswers:number;status:"provisional"|"established";
};
type ShadowSummary={
 mode:"shadow"|"disabled";
 blocked?:"UNATTESTED_LEGACY_ANSWER";
 eventsValidated?:number;eventsScored?:number;eventsIgnored?:number;
 correctAnswers?:number;
 global?:null|{masteryScore:number;reliability:number;breadth:number;domainCount:number;status:string};
 domains?:ShadowDomain[];
 paramsVersion?:string;
 officialV0?:null|{rating:number;modelVersion:string};
 officialScoringChanged?:boolean;
 note?:string;
};

export function ShadowDashboardV412(){
 const [data,setData]=useState<ShadowSummary|null>(null);
 const [isLoading,setIsLoading]=useState(true);
 const [error,setError]=useState<string|null>(null);
 const reload=useCallback(async()=>{
  setIsLoading(true);setError(null);
  try{
   const response=await fetch("/api/admin/v411-shadow",{
    method:"GET",cache:"no-store",headers:{"Accept":"application/json"},
   });
   if(!response.ok)throw new Error("La vérification des preuves V4 n'est pas disponible.");
   const json:unknown=await response.json();
   if(!json||typeof json!=="object"||
      !("mode" in json)||!["shadow","disabled"].includes(String(json.mode)))
    throw new Error("Réponse du laboratoire invalide.");
   setData(json as ShadowSummary);
  }catch(e){
   setData(null);
   setError(e instanceof Error?e.message:"Lecture impossible.");
  }finally{setIsLoading(false);}
 },[]);
 useEffect(()=>{void reload();},[reload]);
 const score=(value:number|undefined|null)=>typeof value==="number"&&Number.isFinite(value)
  ?value.toLocaleString("fr-FR",{maximumFractionDigits:1}):"—";
 const pct=(value:number|undefined|null)=>typeof value==="number"&&Number.isFinite(value)
  ?(value*100).toLocaleString("fr-FR",{maximumFractionDigits:1})+" %":"—";
 return <main className="dark min-h-screen bg-[#0b1020] text-slate-100 [color-scheme:dark]">
  <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-8 sm:py-12">
   <div className="flex flex-wrap items-center justify-between gap-4">
    <div>
     <p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Eurésia · Laboratoire V4.12</p>
     <h1 className="mt-2 text-3xl font-bold tracking-tight">Observation du nouveau scoring</h1>
     <p className="mt-2 max-w-2xl text-sm text-slate-300">
      Candidate 4 + stabilité. Calcul expérimental sur vos seules nouvelles réponses vérifiées.
      Le score officiel V0.1, les XP et les classements ne sont jamais modifiés ici.
     </p>
    </div>
    <div className="flex gap-2">
     <Link href="/admin/v4-lab/cohort" className="rounded-lg border border-violet-400/40 px-4 py-2 text-sm text-violet-100 hover:bg-violet-500/15">Cohorte V4.14</Link>
     <Link href="/admin/v4-lab/readiness" className="rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10">Préparation V4</Link>
     <button type="button" onClick={()=>void reload()} disabled={isLoading}
      className="rounded-lg border border-violet-400/50 bg-violet-500/20 px-4 py-2 text-sm font-medium text-violet-100 hover:bg-violet-500/30 disabled:opacity-60">
       {isLoading?"Actualisation…":"Actualiser"}
     </button>
    </div>
   </div>
   <section className="rounded-2xl border border-amber-300/25 bg-amber-300/[.06] p-5 text-sm text-amber-100">
    <strong>Non officiel · calibration non validée.</strong>
    <p className="mt-2 text-slate-200">Les estimations V0.1 et C4 ont des hypothèses différentes : leurs valeurs
     numériques ne se comparent pas directement. La capture atteste la question émise par le serveur,
     pas la lecture effective de l&apos;écran par un humain.</p>
    <p className="mt-3 text-slate-200"><strong>Attention :</strong> la prévisualisation utilise la base Supabase du jeu public. Une nouvelle mission ajoute une partie normale, des XP et une progression V0.1 à votre compte pilote ; seule l&apos;estimation Candidate 4 reste sans écriture officielle.</p>
   </section>
   {error&&<section role="alert" className="rounded-xl border border-red-400/40 p-5 text-sm text-red-200">{error}</section>}
   {isLoading&&!data&&<p role="status" className="rounded-xl border border-white/10 p-5 text-sm text-slate-300">Vérification de vos nouvelles preuves…</p>}
   {data?.mode==="disabled"&&<p className="rounded-xl border border-white/10 p-5 text-slate-300">La capture expérimentale n&apos;est pas activée dans cet environnement.</p>}
   {data?.blocked&&<section role="alert" className="rounded-2xl border border-amber-300/30 bg-amber-300/[.05] p-5">
    <strong className="text-amber-100">Calcul C4 suspendu — preuves incomplètes</strong>
    <p className="mt-2 text-sm text-slate-200">{data.note}</p>
   </section>}
   {data?.mode==="shadow"&&!data.blocked&&<>
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="État expérimental">
     {[
      {label:"Événements vérifiés",value:String(data.eventsValidated??0)},
      {label:"Réponses valorisées C4",value:String(data.eventsScored??0)},
      {label:"V4 · domaines observés",value:score(data.global?.masteryScore)},
      {label:"Score V0.1 officiel",value:score(data.officialV0?.rating)},
     ].map(item=><div key={item.label} className="rounded-2xl border border-white/10 bg-[#151e32] p-5">
      <p className="text-xs text-slate-400">{item.label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{item.value}</p>
     </div>)}
    </section>
    {data.global&&<section className="rounded-2xl border border-white/10 bg-[#151e32] p-5">
     <h2 className="text-lg font-semibold">Qualité de l&apos;estimation C4</h2>
     {data.global.status==="partial"&&<p className="mt-2 rounded-lg border border-amber-300/20 bg-amber-300/[.05] px-3 py-2 text-sm text-amber-100">
      Score partiel : moyenne calculée sur {data.global.domainCount} domaine{data.global.domainCount>1?"s":""} observé{data.global.domainCount>1?"s":""} sur 7.
      Les autres domaines ne sont pas encore évalués.
     </p>}
     <div className="mt-3 grid gap-4 sm:grid-cols-3">
      <p className="text-sm text-slate-300">Indice de preuves expérimental <strong className="block pt-1 text-xl text-white">{pct(data.global.reliability)}</strong></p>
      <p className="text-sm text-slate-300">Couverture des domaines <strong className="block pt-1 text-xl text-white">{pct(data.global.breadth)}</strong></p>
      <p className="text-sm text-slate-300">Domaines évalués <strong className="block pt-1 text-xl text-white">{data.global.domainCount} / 7</strong></p>
     </div>
     <p className="mt-4 text-xs leading-relaxed text-slate-400">
      {data.correctAnswers??0} réponse{(data.correctAnswers??0)>1?"s":""} correcte{(data.correctAnswers??0)>1?"s":""} sur {data.eventsValidated??0} vérifiée{(data.eventsValidated??0)>1?"s":""}.
      L&apos;indice de preuves dépend notamment des connaissances distinctes et du type de question : ce n&apos;est ni un taux de bonnes réponses, ni une probabilité de maîtrise scientifiquement calibrée.
     </p>
    </section>}
    {data.domains&&data.domains.length>0&&<section className="rounded-2xl border border-white/10 bg-[#151e32] p-5">
     <h2 className="text-lg font-semibold">Résultats par domaine</h2>
     <div className="mt-3 space-y-3">
      {data.domains.map(domain=><div key={domain.domainId} className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-sm">
       <span className="text-slate-300">{domain.displayName??domain.domainId}</span>
       <span className="font-semibold tabular-nums">{score(domain.masteryScore)} / 1000</span>
       <span className="text-slate-400">Fiabilité : {pct(domain.reliability)} · {domain.distinctKnowledge} connaissances · {domain.status==="established"?"Établi":"Provisoire"}</span>
      </div>)}
     </div>
    </section>}
    {(data.eventsValidated??0)===0&&<section className="rounded-2xl border border-white/10 p-5">
     <h2 className="font-semibold">Aucune nouvelle réponse V4.11 vérifiée</h2>
     <p className="mt-2 text-sm text-slate-300">Les anciennes réponses ne sont pas reconstituées. Terminez une nouvelle mission dans cette prévisualisation avec un compte autorisé, puis actualisez.</p>
     <Link href="/jeu" className="mt-3 inline-block rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10">Accéder au jeu</Link>
    </section>}
    {data.paramsVersion&&<p className="text-xs text-slate-500">Version expérimentale : {data.paramsVersion} · Calcul C4 en lecture seule, jusqu&apos;à 600 événements de mission vérifiés par compte pilote</p>}
   </>}
  </div>
 </main>;
}
