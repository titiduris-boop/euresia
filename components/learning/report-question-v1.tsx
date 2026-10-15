"use client";

import { useState } from "react";

type Category="unclear"|"incorrect"|"difficulty"|"other";
const reasons:{value:Category;label:string}[]=[
  {value:"unclear",label:"Question peu claire"},
  {value:"incorrect",label:"Réponse ou correction incorrecte"},
  {value:"difficulty",label:"Difficulté mal adaptée"},
  {value:"other",label:"Autre problème"}
];

export function ReportQuestionV1({source,sourceId,contextId}:{source:"duel"|"presentation"|"mission"|"diagnostic"|"daily";sourceId:string;contextId?:string}){
  const [open,setOpen]=useState(false);
  const [category,setCategory]=useState<Category>("unclear");
  const [comment,setComment]=useState("");
  const [busy,setBusy]=useState(false);
  const [done,setDone]=useState(false);
  const [error,setError]=useState<string|null>(null);
  async function send(event:React.FormEvent){
    event.preventDefault();
    if(busy)return;
    setBusy(true);setError(null);
    try{
      const response=await fetch("/api/question-reports",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({source,sourceId,contextId,category,comment})
      });
      if(!response.ok)throw new Error("Impossible d’envoyer le signalement pour le moment.");
      setDone(true);setOpen(false);
    }catch(e){setError(e instanceof Error?e.message:"Une erreur est survenue.");}
    finally{setBusy(false);}
  }
  if(done)return <p role="status" className="text-xs text-muted-foreground">Merci, ton signalement a été enregistré.</p>;
  return <div className="text-sm">
    <button type="button" className="min-h-11 text-muted-foreground underline underline-offset-4 hover:text-foreground" onClick={()=>setOpen(value=>!value)}
      aria-expanded={open}>Signaler cette question</button>
    {open&&<form className="mt-2 space-y-3 rounded-control border border-card-border bg-card p-4" onSubmit={event=>void send(event)}>
      <p className="font-semibold">Qu’est-ce qui ne va pas ?</p>
      <label className="block space-y-1">Motif
        <select className="min-h-11 w-full rounded-control border border-card-border bg-background px-3" value={category}
          onChange={event=>setCategory(event.target.value as Category)}>{reasons.map(reason=><option key={reason.value} value={reason.value}>{reason.label}</option>)}</select>
      </label>
      <label className="block space-y-1">Précision (facultatif)
        <textarea className="min-h-20 w-full rounded-control border border-card-border bg-background p-3" value={comment} maxLength={600}
          onChange={event=>setComment(event.target.value)} placeholder="Explique brièvement le problème…" />
      </label>
      {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="min-h-11 rounded-control bg-brand px-4 text-white disabled:opacity-50" disabled={busy} type="submit">{busy?"Envoi…":"Envoyer"}</button>
        <button className="min-h-11 rounded-control px-3 underline" type="button" onClick={()=>setOpen(false)}>Annuler</button>
      </div>
    </form>}
  </div>;
}
