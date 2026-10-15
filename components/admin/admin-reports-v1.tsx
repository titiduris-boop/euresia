"use client";
import {useState,useTransition} from "react";
import {setReportStatusV1} from "@/app/admin/actions";
type Report={id:string;created_at:string;category:string;status:string;comment:string;source:string;release_id:string;interaction_id:string;prompt:string|null};
const statuses=[{value:"open",label:"À examiner"},{value:"reviewing",label:"En cours"},{value:"resolved",label:"Résolu"},{value:"dismissed",label:"Écarté"}];
const categories:Record<string,string>={unclear:"Question peu claire",incorrect:"Correction incorrecte",difficulty:"Difficulté mal calibrée",other:"Autre"};
export function AdminReportsV1({reports}:{reports:Report[]}){
 const [filter,setFilter]=useState("all"),[query,setQuery]=useState(""),[pending,start]=useTransition(),[error,setError]=useState<string|null>(null);
 const visible=reports.filter(r=>(filter==="all"||r.status===filter)&&(!query||[r.prompt,r.comment,r.source,r.interaction_id].some(value=>value?.toLocaleLowerCase("fr-FR").includes(query.toLocaleLowerCase("fr-FR")))));
 return <section id="signalements" className="space-y-5">
 <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-500">Modération</p><h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Signalements des joueurs</h2></div>
 <label className="flex items-center gap-2 text-sm">Statut
 <select value={filter} onChange={e=>setFilter(e.target.value)} className="min-h-11 rounded-xl border border-border/70 bg-card px-3">
 <option value="all">Tous</option>{statuses.map(s=><option value={s.value} key={s.value}>{s.label}</option>)}</select></label></div>
 <div className="flex flex-wrap items-center justify-between gap-3"><label className="flex-1 text-sm"><span className="sr-only">Rechercher un signalement</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher une question, un commentaire..." className="w-full min-h-11 rounded-xl border border-border/70 bg-card px-4 outline-none focus:ring-2 focus:ring-violet-500/40" /></label><span className="text-xs text-muted-foreground">{visible.length} / {reports.length} affichés · 200 derniers maximum</span></div>
 {error&&<p role="alert" className="text-red-600">{error}</p>}
 {visible.length===0&&<p className="rounded-2xl border border-border/60 bg-card/85 p-8 text-center text-muted-foreground">Aucun signalement pour ce filtre.</p>}
 <div className="grid gap-3">{visible.map(r=><article key={r.id} className="space-y-4 rounded-2xl border border-border/60 bg-card/85 p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
  <div className="flex flex-wrap items-center justify-between gap-2"><p className="inline-flex items-center rounded-full bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-600 dark:text-violet-300">{categories[r.category]??r.category}</p><span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("fr-FR")}</span></div>
  <p className="text-base font-semibold leading-relaxed">{r.prompt??"Question indisponible dans le catalogue versionné"}</p>
  {r.comment&&<blockquote className="rounded-r-xl border-l-2 border-violet-500/50 bg-muted/40 px-4 py-3 text-sm leading-relaxed">{r.comment}</blockquote>}
  <p className="break-all text-xs leading-relaxed text-muted-foreground">Mode : {r.source} · Version : {r.release_id} · Question : {r.interaction_id}</p>
  <label className="flex flex-wrap items-center gap-2 text-sm">Traitement
  <select disabled={pending} value={r.status} onChange={e=>{setError(null);start(async()=>{const result=await setReportStatusV1(r.id,e.target.value);if(!result.ok)setError(result.error??"Échec de la mise à jour");});}} className="min-h-11 rounded-xl border border-border/70 bg-background px-3 focus:ring-2 focus:ring-violet-500/40">
  {statuses.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
 </article>)}</div>
 </section>;
}
