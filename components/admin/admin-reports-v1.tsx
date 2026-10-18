"use client";
import {useState,useTransition} from "react";
import {setReportStatusV1} from "@/app/admin/actions";

type Report={id:string;created_at:string;category:string;status:string;comment:string;source:string;release_id:string;interaction_id:string;prompt:string|null};
const statuses=[{value:"open",label:"À examiner"},{value:"reviewing",label:"En cours"},{value:"resolved",label:"Résolu"},{value:"dismissed",label:"Écarté"}];
const categories:Record<string,string>={unclear:"Question peu claire",incorrect:"Correction incorrecte",difficulty:"Difficulté mal calibrée",other:"Autre"};
const statusColors:Record<string,string>={open:"border-amber-400/20 bg-amber-400/10 text-amber-200",reviewing:"border-blue-400/20 bg-blue-400/10 text-blue-200",resolved:"border-emerald-400/20 bg-emerald-400/10 text-emerald-200",dismissed:"border-white/10 bg-white/5 text-slate-300"};
const control="min-h-10 rounded-lg border border-white/10 bg-[#141b2b] px-3 text-xs text-slate-200 disabled:cursor-wait disabled:opacity-60";
export function AdminReportsV1({reports}:{reports:Report[]}){
 const [filter,setFilter]=useState("all"),[query,setQuery]=useState(""),[pending,start]=useTransition(),[error,setError]=useState<string|null>(null),[message,setMessage]=useState("");
 const visible=reports.filter(r=>(filter==="all"||r.status===filter)&&(!query||[r.prompt,r.comment,r.source,r.interaction_id].some(value=>value?.toLocaleLowerCase("fr-FR").includes(query.toLocaleLowerCase("fr-FR")))));
 return <section id="signalements" aria-labelledby="reports-title" aria-busy={pending} className="scroll-mt-6 space-y-3">
  <div className="flex flex-wrap items-end justify-between gap-3">
   <div><div className="flex flex-wrap items-center gap-2"><h2 id="reports-title" className="text-xl font-semibold tracking-tight">Signalements</h2><span className="rounded-md border border-amber-400/20 bg-amber-400/10 px-2 py-1 text-[11px] text-amber-200">{reports.filter(r=>r.status==="open").length} à examiner</span></div><p className="mt-1 text-[11px] text-muted-foreground">{reports.length} récents · {reports.filter(r=>r.status==="resolved").length} résolus · 200 derniers maximum</p></div>
   <div className="flex w-full flex-wrap items-end gap-2 md:w-auto">
    <label className="min-w-0 flex-1 md:w-64"><span className="sr-only">Rechercher un signalement</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Question, commentaire, mode, identifiant…" className={control+" w-full"}/></label>
    <label className="flex items-center gap-2 text-xs text-muted-foreground"><span className="sr-only">Filtrer par statut</span><select aria-label="Filtrer par statut" value={filter} onChange={e=>setFilter(e.target.value)} className={control}><option value="all">Tous les statuts</option>{statuses.map(s=><option value={s.value} key={s.value}>{s.label}</option>)}</select></label>
   </div>
  </div>
  <p aria-live="polite" className="text-[11px] text-muted-foreground">{visible.length} / {reports.length} affichés{pending?" · Mise à jour…":message?" · "+message:""}</p>
  {error&&<p role="alert" className="rounded-lg border border-red-400/20 bg-red-400/10 px-3 py-2 text-xs text-red-200">{error}</p>}
  {visible.length===0&&<div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-8 text-center"><p className="text-sm font-medium">{reports.length===0?"Aucun signalement à afficher":"Aucun résultat"}</p><p className="mt-1 text-xs text-muted-foreground">{reports.length===0?"Les signalements des joueurs apparaîtront ici.":"Essayez un autre terme ou un autre statut."}</p></div>}
  <div className="grid gap-3">{visible.map(r=><article key={r.id} className="min-w-0 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4 transition-colors hover:border-white/15">
   <div className="flex flex-wrap items-center justify-between gap-2">
    <div className="flex flex-wrap items-center gap-2"><h3 className="text-xs font-medium text-violet-200">{categories[r.category]??r.category}</h3><span className={"rounded-md border px-2 py-0.5 text-[11px] "+(statusColors[r.status]??statusColors.dismissed)}>{statuses.find(s=>s.value===r.status)?.label??r.status}</span></div>
    <time dateTime={r.created_at} className="text-[11px] text-muted-foreground">{new Date(r.created_at).toLocaleString("fr-FR",{timeZone:"Europe/Paris"})}</time>
   </div>
   <p className="mt-2 break-words text-sm font-medium leading-6 [overflow-wrap:anywhere]">{r.prompt??"Question indisponible dans le catalogue versionné"}</p>
   {r.comment&&<blockquote className="mt-2 whitespace-pre-wrap break-words rounded-r-md border-l-2 border-violet-400/40 bg-white/[0.03] px-3 py-2 text-xs leading-5 text-slate-300 [overflow-wrap:anywhere]"><span className="mb-1 block text-[10px] font-medium text-muted-foreground">Commentaire du joueur</span>{r.comment}</blockquote>}
   <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-white/[0.06] pt-3">
    <dl className="min-w-0 flex-1 space-y-1 break-all text-[11px] leading-4 text-muted-foreground"><div><dt className="inline">Source : </dt><dd className="inline">{r.source}</dd></div><div><dt className="inline">Version : </dt><dd className="inline">{r.release_id}</dd></div><div><dt className="inline">Question : </dt><dd className="inline">{r.interaction_id}</dd></div></dl>
    <label className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">Traitement
     <select aria-label={"Statut du signalement "+r.id} disabled={pending} value={r.status} onChange={e=>{setError(null);setMessage("");start(async()=>{try{const result=await setReportStatusV1(r.id,e.target.value);if(!result.ok)setError(result.error??"Échec de la mise à jour");else setMessage("Statut mis à jour");}catch{setError("Impossible de mettre à jour le statut. Réessayez.");}});}} className={control}>
      {statuses.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}
     </select>
    </label>
   </div>
  </article>)}</div>
 </section>;
}
