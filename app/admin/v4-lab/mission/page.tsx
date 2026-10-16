import {Suspense} from "react";
import Link from "next/link";
import {requireAdminV1} from "@/lib/admin/admin-access-v1";
import {calculateKnowledgeRatingV4Candidate3} from "@/lib/learning/knowledge-rating-v4-candidate-3";
import {explainV4Progress} from "@/lib/learning/progression-feedback-v4";
import {recommendReviewsV4} from "@/lib/learning/review-recommendations-v4";
import type {KnowledgeRatingEvidence} from "@/lib/learning/knowledge-rating-v0";
export const metadata={title:"Fin de mission V4.7 — Eurésia",robots:{index:false,follow:false}};
const themes=[
 {name:"Les grandes découvertes scientifiques",domain:"Sciences",level:2,correct:3,total:3,xp:45,mastery:.8,base:.7,confidence:.72,nodes:10,review:"Les états de la matière"},
 {name:"Les repères de l'Histoire",domain:"Histoire",level:2,correct:2,total:3,xp:30,mastery:.7,base:.67,confidence:.55,nodes:5,review:"Les grandes périodes historiques"},
 {name:"Premiers pas en géographie",domain:"Géographie",level:1,correct:1,total:3,xp:15,mastery:.5,base:.6,confidence:.25,nodes:2,review:"Les continents et les océans"}
] as const;
function evidenceFor(t:typeof themes[number],after:boolean):KnowledgeRatingEvidence[]{
 return Array.from({length:t.nodes},(_,i)=>({knowledgeNodeId:t.domain+"-"+i,domainId:t.domain,baseDifficulty:t.level,importance:3,mastery:after&&i===0?t.mastery:t.base,confidence:t.confidence}));
}
async function Content(){
 await requireAdminV1();
 return <main className="dark min-h-screen bg-[#0c101b] text-slate-100 [color-scheme:dark]"><div className="mx-auto max-w-5xl space-y-6 px-4 py-7 sm:px-7">
 <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5"><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Eurésia · V4.7</p><h1 className="mt-1 text-2xl font-semibold">Fin de mission · Prototype</h1><p className="mt-1 text-sm text-slate-400">Scénarios fictifs, XP indicatifs, aucun score ou historique réel modifié.</p></div><Link href="/admin/v4-lab" className="rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10">← Laboratoire V4</Link></header>
 <div className="grid gap-4 md:grid-cols-2">
 {themes.map(t=>{
  const before=calculateKnowledgeRatingV4Candidate3(evidenceFor(t,false));
  const after=calculateKnowledgeRatingV4Candidate3(evidenceFor(t,true));
  const d=after.domains[0],prev=before.domains[0];
  const low=d.reliability<.35;
  const review=recommendReviewsV4([{knowledgeNodeId:t.review,domainId:t.domain,mastery:t.correct<t.total?.3:.55,confidence:t.confidence,lastSeenAt:null,nextReviewAt:"2026-01-01T00:00:00Z",failedReviews:t.correct<t.total?2:0,successfulReviews:1}],"2026-10-16T00:00:00Z",1);
  const feedback=explainV4Progress({domainLabel:t.domain,previousRating:prev.masteryScore,nextRating:d.masteryScore,reliability:d.reliability,correct:t.correct,answered:t.total,reviewSuggestions:review.map(()=>t.review)});
  return <article key={t.domain} className="space-y-4 rounded-2xl border border-white/10 bg-[#161c2d] p-5">
   <div className="flex items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-wider text-violet-300">{t.domain} · Niveau {t.level}</p><h2 className="mt-1 text-lg font-semibold">{t.name}</h2></div><span className="rounded-full bg-white/10 px-3 py-1 text-xs">Simulation</span></div>
   <div className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-white/5 p-3"><p className="text-xs text-slate-400">Bonnes réponses</p><p className="mt-1 text-2xl font-bold">{t.correct}/{t.total}</p></div><div className="rounded-xl bg-violet-400/10 p-3"><p className="text-xs text-violet-200">XP gagnés · exemple</p><p className="mt-1 text-2xl font-bold text-violet-200">+{t.xp} XP</p></div></div>
   <div className="rounded-xl border border-white/10 p-4"><p className="text-xs text-slate-400">Maîtrise de {t.domain}</p><div className="mt-1 flex flex-wrap items-end justify-between gap-2"><p className="text-2xl font-semibold">{low?"En cours d'évaluation":d.masteryScore+" / 1000"}</p><span className="text-xs text-slate-400">Fiabilité : {Math.round(d.reliability*100)} %</span></div><p className="mt-2 text-xs text-slate-400">{low?"Le score reste masqué pendant cette estimation très incertaine.":feedback.delta===null?"Première estimation":feedback.delta>0?"Évolution estimée : +"+feedback.delta:feedback.delta<0?"Évolution estimée : "+feedback.delta:"Maîtrise estimée stable"} — la fiabilité reste distincte de la maîtrise.</p></div>
   <div className="space-y-2 rounded-xl bg-white/[.04] p-4"><h3 className="text-sm font-semibold">{feedback.headline}</h3><p className="text-sm leading-relaxed text-slate-300">{feedback.summary}</p><p className="text-sm text-violet-200">{feedback.nextStep}</p></div>
   <div className="grid gap-2 sm:grid-cols-2"><div className="rounded-lg border border-white/15 px-3 py-2 text-center text-sm">Approfondir · {t.review}</div><div className="rounded-lg border border-violet-400/25 bg-violet-400/10 px-3 py-2 text-center text-sm text-violet-200">Continuer l'apprentissage</div></div>
   <p className="text-xs text-slate-500">Actions présentées uniquement à titre de maquette ; aucun lancement de révision ni attribution d'XP.</p>
  </article>;
 })}
 </div>
 <p className="text-xs text-slate-500">Ce laboratoire teste la présentation de fin de mission, pas la validité statistique des modèles. Les scores synthétiques sont calculés sans connexion aux données des joueurs.</p>
 </div></main>;
}
export default function Page(){return <Suspense fallback={<main className="p-8">Chargement du prototype…</main>}><Content/></Suspense>;}
