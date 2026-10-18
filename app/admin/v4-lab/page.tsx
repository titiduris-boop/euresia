import {Suspense} from "react";
import Link from "next/link";
import {requireAdminV1} from "@/lib/admin/admin-access-v1";
import {calculateKnowledgeRatingV4Candidate3} from "@/lib/learning/knowledge-rating-v4-candidate-3";
import {recommendReviewsV4} from "@/lib/learning/review-recommendations-v4";
import {explainV4Progress} from "@/lib/learning/progression-feedback-v4";
import type {KnowledgeRatingEvidence} from "@/lib/learning/knowledge-rating-v0";
export const metadata={title:"Laboratoire V4 — Eurésia",robots:{index:false,follow:false}};
const domains=["Sciences","Histoire","Géographie","Sport","Arts & Culture","Économie","Politique"];
const profiles=[
 {name:"Spécialiste",description:"Fort en Sciences, autres domaines inexplorés",kind:"specialist"},
 {name:"Débutant",description:"Premiers acquis, estimation encore fragile",kind:"beginner"},
 {name:"Généraliste",description:"Connaissances réparties entre sept domaines",kind:"generalist"},
 {name:"Expert incertain",description:"Bonnes réponses, preuves encore insuffisantes",kind:"uncertain"}
] as const;
function make(kind:string):KnowledgeRatingEvidence[]{
 const choices=kind==="generalist"?domains:domains.slice(0,1);
 return choices.flatMap((domain,index)=>{
  const count=kind==="beginner"?2:kind==="uncertain"?8:10;
  const difficulty=kind==="beginner"?1:kind==="uncertain"?5:kind==="specialist"?4:2+(index%2);
  const mastery=kind==="beginner"?.8:kind==="uncertain"?.9:kind==="specialist"?.85:.75;
  const confidence=kind==="uncertain"?.15:kind==="beginner"?.4:.8;
  return Array.from({length:count},(_,i)=>({knowledgeNodeId:domain+"-"+i,domainId:domain,baseDifficulty:difficulty,importance:3,mastery,confidence}));
 });
}
async function Content(){
 await requireAdminV1();
 return <main className="dark min-h-screen bg-[#0c101b] text-slate-100 [color-scheme:dark]"><div className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-7">
 <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
 <div><p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Eurésia · V4.6–V4.8</p><h1 className="mt-2 text-2xl font-semibold">Laboratoire de progression</h1><p className="mt-2 text-sm text-slate-400">Prévisualisation pédagogique sur profils synthétiques. Aucun score réel modifié.</p></div>
 <div className="flex flex-wrap gap-2"><Link href="/admin/v4-lab/mission" className="rounded-lg border border-violet-400/30 bg-violet-400/10 px-3 py-2 text-sm text-violet-200 hover:bg-violet-400/20">Scénarios fictifs V4.7 →</Link><Link href="/admin/v4-lab/mission?mode=real" className="rounded-lg border border-violet-400/30 bg-violet-400/10 px-3 py-2 text-sm text-violet-200 hover:bg-violet-400/20">Missions réelles — lecture seule →</Link><Link href="/admin" className="rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10">← Administration</Link></div>
 </header>
 <div className="grid gap-4 md:grid-cols-2">
 {profiles.map(p=>{
  const evidence=make(p.kind),result=calculateKnowledgeRatingV4Candidate3(evidence);
  const selected=result.domains[0];
  const reviews=recommendReviewsV4(evidence.slice(0,3).map((e,i)=>({knowledgeNodeId:e.knowledgeNodeId,domainId:e.domainId,mastery:i===0?.3:e.mastery,confidence:e.confidence,lastSeenAt:null,nextReviewAt:i===0?"2026-01-01T00:00:00Z":null,failedReviews:i===0?2:0,successfulReviews:1})),"2026-10-16T00:00:00Z",2);
  const feedback=explainV4Progress({domainLabel:selected?.domainId??"Découverte",previousRating:null,nextRating:selected?.masteryScore??null,reliability:selected?.reliability??0,correct:2,answered:3,reviewSuggestions:reviews.map(()=>p.kind==="generalist"?"Les repères de géographie":"Les notions essentielles de sciences")});
  return <article key={p.kind} className="space-y-4 rounded-2xl border border-white/10 bg-[#161c2d] p-5">
   <div><h2 className="text-lg font-semibold">{p.name}</h2><p className="mt-1 text-xs text-slate-400">{p.description}</p></div>
   <div className="flex items-end justify-between gap-3"><div><p className="text-xs text-slate-400">Maîtrise observée</p><p className="mt-1 text-3xl font-bold tabular-nums">{result.global?.reliability!==undefined&&result.global.reliability<.35?"En cours":result.global?.masteryScore??"—"}{result.global&&result.global.reliability>=.35&&<span className="ml-1 text-xs font-normal text-slate-400">/ 1000</span>}</p></div><span className="rounded-full border border-violet-400/25 bg-violet-400/10 px-2 py-1 text-xs text-violet-200">{result.global?.status==="partial"?"Couverture partielle":"Domaines observés"}</span></div>
   <div className="grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl bg-white/5 p-3"><p className="text-xs text-slate-400">Fiabilité estimée</p><p className="mt-1 font-semibold">{Math.round((result.global?.reliability??0)*100)} %</p></div><div className="rounded-xl bg-white/5 p-3"><p className="text-xs text-slate-400">Couverture</p><p className="mt-1 font-semibold">{result.global?.domainCount??0} / 7 domaines</p></div></div>
   <div><p className="mb-2 text-xs text-slate-400">Niveau par domaine</p><div className="space-y-2">{result.domains.map(d=><div key={d.domainId} className="flex justify-between gap-2 text-sm"><span>{d.domainId}</span><span className="tabular-nums">{d.reliability<.35?"En cours d’évaluation":d.masteryScore} · fiabilité {Math.round(d.reliability*100)} %</span></div>)}</div></div>
   <div className="rounded-xl border border-white/10 bg-white/[.03] p-3"><p className="text-sm font-semibold">{feedback.headline}</p><p className="mt-2 text-xs leading-relaxed text-slate-300">{feedback.summary}</p><p className="mt-2 text-xs text-violet-300">{feedback.nextStep}</p></div>
  </article>;
 })}
 </div>
 <p className="text-xs leading-relaxed text-slate-500">Données entièrement synthétiques et déterministes. Les indicateurs de fiabilité sont des scores de modèle, pas des probabilités de justesse statistiquement étalonnées. Ce laboratoire ne fournit pas une validation pédagogique.</p>
 </div></main>;
}
export default function Page(){return <Suspense fallback={<main className="p-8">Chargement du laboratoire…</main>}><Content/></Suspense>;}
