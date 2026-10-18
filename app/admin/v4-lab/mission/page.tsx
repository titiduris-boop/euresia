import {Suspense} from "react";
import Link from "next/link";
import {ArrowLeft, FlaskConical} from "lucide-react";
import {EuresiaBrand} from "@/components/brand/euresia-brand";
import {MissionCompletionPreviewV4} from "@/components/admin/mission-completion-preview-v4";
import {RealMissionLabV48} from "@/components/admin/real-mission-lab-v4";
import {requireAdminV1} from "@/lib/admin/admin-access-v1";
import {calculateKnowledgeRatingV4Candidate3} from "@/lib/learning/knowledge-rating-v4-candidate-3";
import {explainV4Progress} from "@/lib/learning/progression-feedback-v4";
import {recommendReviewsV4} from "@/lib/learning/review-recommendations-v4";
import type {KnowledgeRatingEvidence} from "@/lib/learning/knowledge-rating-v0";
export const metadata={title:"Fin de mission V4.8 — Eurésia",robots:{index:false,follow:false}};
type SearchParams=Promise<Record<string,string|string[]|undefined>>;
const themes=[
 {name:"Les grandes découvertes scientifiques",domain:"Sciences",level:2,correct:3,total:3,xp:45,mastery:.8,base:.7,confidence:.72,nodes:10,review:"Les états de la matière"},
 {name:"Les repères de l'Histoire",domain:"Histoire",level:2,correct:2,total:3,xp:30,mastery:.7,base:.67,confidence:.55,nodes:5,review:"Les grandes périodes historiques"},
 {name:"Premiers pas en géographie",domain:"Géographie",level:1,correct:1,total:3,xp:15,mastery:.5,base:.6,confidence:.25,nodes:2,review:"Les continents et les océans"}
] as const;
function evidenceFor(t:typeof themes[number],after:boolean):KnowledgeRatingEvidence[]{
 return Array.from({length:t.nodes},(_,i)=>({knowledgeNodeId:t.domain+"-"+i,domainId:t.domain,baseDifficulty:t.level,importance:3,mastery:after&&i===0?t.mastery:t.base,confidence:t.confidence}));
}
async function Content({searchParams}:{searchParams:SearchParams}){
 await requireAdminV1();
 const params=await searchParams;
 const real=params.mode==="real";
 const requestedRun=Array.isArray(params.run)?"invalid":params.run;
 return <main className="dark min-h-screen bg-[#0c101b] bg-[radial-gradient(ellipse_at_50%_0%,rgba(124,58,237,0.08),transparent_45%)] text-slate-100 [color-scheme:dark]">
 <div className="mx-auto max-w-7xl px-4 pb-8 pt-5 sm:px-6 sm:pb-10 sm:pt-6">
  <header className="mb-5 sm:mb-6">
   <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
    <div className="flex items-center gap-3"><EuresiaBrand variant="compact" eager/><span className="border-l border-white/10 pl-3 text-[11px] text-slate-400">Laboratoire V4.8</span></div>
    <Link href="/admin/v4-lab" className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-xs font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"><ArrowLeft aria-hidden="true" className="size-3.5"/>Laboratoire V4</Link>
   </div>
   <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
    <div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">L’apprentissage continue.</h1><p className="mt-2 text-sm leading-6 text-slate-400">{real?"Fin de mission · Observation expérimentale en lecture seule.":"Fin de mission · Trois scénarios pour explorer la progression."}</p></div>
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-slate-400"><FlaskConical aria-hidden="true" className="size-3"/>{real?"V4 expérimentale · Lecture seule":"Prototype · Données simulées"}</span>
   </div>
   <p className="mt-3 text-[11px] leading-5 text-slate-500">{real?"Accès administrateur uniquement. Aucun moteur V4 activé pour les joueurs.":"Scénarios fictifs, XP indicatifs, aucun score ou historique réel modifié."}</p>
   <nav aria-label="Mode du laboratoire" className="mt-4 flex flex-wrap gap-2 text-xs">
    {[{href:"/admin/v4-lab/mission",active:!real,label:"Scénarios fictifs V4.7"},{href:"/admin/v4-lab/mission?mode=real",active:real,label:"Missions réelles — lecture seule"}].map(item=><Link key={item.href} href={item.href} aria-current={item.active?"page":undefined} className={"min-h-10 rounded-lg border px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 "+(item.active?"border-violet-300/20 bg-violet-300/10 text-violet-200":"border-white/10 text-slate-400 hover:bg-white/5 hover:text-white")}>{item.label}</Link>)}
   </nav>
  </header>
 {real?<Suspense key={requestedRun??"latest"} fallback={<p role="status" className="rounded-xl border border-white/10 p-5 text-sm text-slate-400">Chargement des missions réelles…</p>}><RealMissionLabV48 requestedRun={requestedRun}/></Suspense>:<>
 <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
 {themes.map(t=>{
  const before=calculateKnowledgeRatingV4Candidate3(evidenceFor(t,false));
  const after=calculateKnowledgeRatingV4Candidate3(evidenceFor(t,true));
  const d=after.domains[0],prev=before.domains[0];
  const low=d.reliability<.35;
  const review=recommendReviewsV4([{knowledgeNodeId:t.review,domainId:t.domain,mastery:t.correct<t.total?.3:.55,confidence:t.confidence,lastSeenAt:null,nextReviewAt:"2026-01-01T00:00:00Z",failedReviews:t.correct<t.total?2:0,successfulReviews:1}],"2026-10-16T00:00:00Z",1);
  const feedback=explainV4Progress({domainLabel:t.domain,previousRating:prev.masteryScore,nextRating:d.masteryScore,reliability:d.reliability,correct:t.correct,answered:t.total,reviewSuggestions:review.map(()=>t.review)});
  return <MissionCompletionPreviewV4 key={t.domain} mission={t} masteryScore={d.masteryScore} reliability={d.reliability} lowReliability={low} feedback={feedback}/>;
 })}
 </div>
 <p className="mt-6 border-t border-white/[0.08] pt-5 text-[11px] leading-6 text-slate-500">Ce laboratoire teste la présentation de fin de mission, pas la validité statistique des modèles. Les scores synthétiques sont calculés sans connexion aux données des joueurs.</p>
 </>}
 </div></main>;
}
export default function Page({searchParams}:{searchParams:SearchParams}){return <Suspense fallback={<main className="dark min-h-screen bg-[#0c101b] p-8 text-slate-300"><p role="status">Chargement du laboratoire…</p></main>}><Content searchParams={searchParams}/></Suspense>;}
