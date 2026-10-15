"use client";
import {useState,useTransition} from "react";
import {setReportStatusV1} from "@/app/admin/actions";
type Report={id:string;created_at:string;category:string;status:string;comment:string;source:string;release_id:string;interaction_id:string;prompt:string|null};
const statuses=[{value:"open",label:"À examiner"},{value:"reviewing",label:"En cours"},{value:"resolved",label:"Résolu"},{value:"dismissed",label:"Écarté"}];
const categories:Record<string,string>={unclear:"Question peu claire",incorrect:"Correction incorrecte",difficulty:"Difficulté mal calibrée",other:"Autre"};
export function AdminReportsV1({reports}:{reports:Report[]}){
 const [filter,setFilter]=useState("all"),[pending,start]=useTransition(),[error,setError]=useState<string|null>(null);
 const visible=reports.filter(r=>filter==="all"||r.status===filter);
 return <div className="space-y-5">
 <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Signalements des joueurs</h2>
 <label className="flex items-center gap-2 text-sm">Statut
 <select value={filter} onChange={e=>setFilter(e.target.value)} className="min-h-11 rounded-control border border-card-border bg-card px-3">
 <option value="all">Tous</option>{statuses.map(s=><option value={s.value} key={s.value}>{s.label}</option>)}</select></label></div>
 <p className="text-sm text-muted-foreground">{visible.length} signalement(s) affiché(s) sur les 200 derniers.</p>
 {error&&<p role="alert" className="text-red-600">{error}</p>}
 {visible.length===0&&<p className="rounded-control border border-card-border p-5">Aucun signalement pour ce filtre.</p>}
 <div className="grid gap-3">{visible.map(r=><article key={r.id} className="rounded-control border border-card-border bg-card p-5 space-y-3">
  <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{categories[r.category]??r.category}</p><span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("fr-FR")}</span></div>
  <p className="text-base font-medium">{r.prompt??"Question indisponible dans le catalogue versionné"}</p>
  {r.comment&&<blockquote className="border-l-2 border-border pl-3 text-sm">{r.comment}</blockquote>}
  <p className="break-all text-xs text-muted-foreground">Mode : {r.source} · Version : {r.release_id} · Question : {r.interaction_id}</p>
  <label className="flex flex-wrap items-center gap-2 text-sm">Traitement
  <select disabled={pending} value={r.status} onChange={e=>{setError(null);start(async()=>{const result=await setReportStatusV1(r.id,e.target.value);if(!result.ok)setError(result.error??"Échec de la mise à jour");});}} className="min-h-11 rounded-control border border-card-border bg-background px-3">
  {statuses.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
 </article>)}</div>
 </div>;
}
