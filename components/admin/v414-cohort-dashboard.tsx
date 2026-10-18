"use client";

import Link from "next/link";
import {useCallback,useEffect,useState,type FormEvent} from "react";

type CohortDomain={
 id:string;name:string;slug:string;events:number;correct:number;
 players:number;distinct_knowledge:number;
};
type Stratum={interaction_type:string;difficulty:number;events:number;players:number};
type Invited={username:string;status:string};
type CohortReport={
 version:string;eventsTotal:number;eventsVerified:number;eventsRejected:number;
 participants:number;missions:number;knowledge:number;answeredWithoutEvidence:number;
 domains:CohortDomain[];formatDifficulty:Stratum[];
 invited:number;activePilots:number;withdrawn:number;
 owner:boolean;invitees:Invited[];experimentalOnly:boolean;
 officialScoringChanged:boolean;
 eligibility:{initialExplorationPlayerTarget:number;distinctKnowledgePerDomainTarget:number;
 minimumFormatDifficultyCells:number;holdoutCalibrated:boolean;scoringV4ProductionAllowed:boolean};
};
const fmtName=(f:string)=>f==="qcm"?"QCM":f==="true_false"?"Vrai / faux":"Réponse libre";
const percent=(value:number,max:number)=>max?Math.min(100,Math.round(value/max*100)):0;

export function CohortDashboardV414(){
 const [report,setReport]=useState<CohortReport|null>(null);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState<string|null>(null);
 const [pseudo,setPseudo]=useState("");
 const [inviting,setInviting]=useState(false);
 const [feedback,setFeedback]=useState<string|null>(null);

 const refresh=useCallback(async()=>{
  setLoading(true);setError(null);
  try{
   const response=await fetch("/api/admin/v414-cohort",{cache:"no-store"});
   if(!response.ok)throw new Error("Rapport de cohorte temporairement indisponible.");
   const data=await response.json() as CohortReport;
   if(data.version!=="v4.14-cohort-readiness-1"||!Array.isArray(data.domains)||
      data.domains.length!==7||data.officialScoringChanged!==false)
    throw new Error("Rapport V4.14 incohérent.");
   setReport(data);
  }catch(e){setReport(null);setError(e instanceof Error?e.message:"Chargement impossible")}
  finally{setLoading(false)}
 },[]);
 useEffect(()=>{void refresh()},[refresh]);
 const invite=async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();setInviting(true);setFeedback(null);
  try{
   const response=await fetch("/api/admin/v414-pilot-invite",{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({username:pseudo.trim()}),
   });
   const result=await response.json() as {error?:string;status?:string;username?:string};
   if(!response.ok)throw new Error(result.error??"Invitation impossible.");
   setFeedback(result.status==="active"
    ?"Ce joueur participe déjà au pilote."
    :"Invitation préparée. Le joueur doit encore accepter sur /v4-pilot.");
   setPseudo("");await refresh();
  }catch(error){setFeedback(error instanceof Error?error.message:"Invitation impossible.")}
  finally{setInviting(false)}
 };
 const formats=["qcm","true_false","short_answer"];
 const matrix=report?.formatDifficulty??[];
 const filled=matrix.filter(x=>x.events>0).length;
 const corrupt=(report?.eventsRejected??0)+(report?.answeredWithoutEvidence??0);
 return <main className="min-h-screen bg-[#0b1020] px-4 py-8 text-white sm:px-8">
  <div className="mx-auto max-w-6xl space-y-7">
   <div className="flex flex-wrap items-start justify-between gap-5">
    <div>
     <p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Eurésia · V4.14</p>
     <h1 className="mt-2 text-3xl font-semibold tracking-tight">Cohorte de validation du scoring</h1>
     <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
      Couverture réelle des sept domaines, trois formats et cinq difficultés.
      Les premières données ne suffisent pas encore pour étalonner un score individuel.
     </p>
    </div>
    <div className="flex flex-wrap gap-2">
     <Link href="/admin/v4-lab/shadow" className="rounded-xl border border-white/20 px-4 py-2 text-sm hover:bg-white/10">Score expérimental</Link>
     <button onClick={()=>void refresh()} disabled={loading}
      className="rounded-xl border border-violet-400/40 bg-violet-500/15 px-4 py-2 text-sm text-violet-100 hover:bg-violet-500/25 disabled:opacity-50">
      {loading?"Actualisation…":"Actualiser"}
     </button>
    </div>
   </div>

   <section className="rounded-2xl border border-amber-300/25 bg-amber-300/[.05] p-5 text-sm leading-relaxed text-amber-100">
    <strong>Phase pilote — V0.1 reste officiel.</strong>
    <p className="mt-1 text-slate-300">Les seuils présentés ci-dessous sont des objectifs de recrutement et de couverture exploratoires.
     Ils ne constituent pas une preuve de calibration ou de capacité prédictive de Candidate 4.
     Le passage en production reste bloqué par les contrôles de sécurité, de sauvegarde et de validation indépendante.</p>
   </section>

   {error&&<p role="alert" className="rounded-xl border border-red-400/30 p-4 text-sm text-red-200">{error}</p>}
   {!report&&loading&&<p role="status" className="text-sm text-slate-400">Lecture des preuves agrégées…</p>}
   {report&&<>
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
     {[
      {label:"Joueurs observés",value:`${report.participants} / ${report.eligibility.initialExplorationPlayerTarget}`},
      {label:"Réponses vérifiées",value:String(report.eventsVerified)},
      {label:"Domaines couverts",value:`${report.domains.filter(d=>d.events>0).length} / 7`},
      {label:"Formats × difficultés observés",value:`${filled} / 15`},
     ].map(card=><div key={card.label} className="rounded-2xl border border-white/10 bg-[#151e32] p-5">
      <p className="text-xs text-slate-400">{card.label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{card.value}</p>
     </div>)}
    </section>
    {corrupt>0&&<section role="alert" className="rounded-xl border border-red-400/40 bg-red-400/5 p-4 text-sm text-red-200">
     Intégrité expérimentale à examiner : {report.eventsRejected} événements rejetés et {report.answeredWithoutEvidence} réponses liées à des présentations sans événement.
    </section>}
    <section className="rounded-2xl border border-white/10 bg-[#151e32] p-5 sm:p-7">
     <h2 className="text-xl font-semibold">Couverture par domaine</h2>
     <p className="mt-1 text-xs text-slate-400">Cible exploratoire : 8 connaissances distinctes par domaine, réparties entre plusieurs joueurs.</p>
     <div className="mt-6 grid gap-4 md:grid-cols-2">
      {report.domains.map(d=><div key={d.id} className="rounded-xl border border-white/10 bg-[#0d1529] p-4">
       <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-100">{d.name}</h3>
        <span className="text-xs tabular-nums text-slate-300">{d.distinct_knowledge} / 8</span>
       </div>
       <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-700/80" role="progressbar"
        aria-label={`Connaissances observées en ${d.name}`} aria-valuemin={0} aria-valuemax={8} aria-valuenow={Math.min(8,d.distinct_knowledge)}>
        <div className="h-full rounded-full bg-violet-400" style={{width:`${percent(d.distinct_knowledge,8)}%`}}/>
       </div>
       <p className="mt-3 text-xs text-slate-400">{d.events} réponses · {d.players} joueur{d.players>1?"s":""} · {d.correct} correctes</p>
      </div>)}
     </div>
    </section>
    <section className="rounded-2xl border border-white/10 bg-[#151e32] p-5 sm:p-7">
     <h2 className="text-xl font-semibold">Matrice format × difficulté</h2>
     <p className="mt-1 text-xs text-slate-400">Chaque case indique le nombre réel de réponses V4 vérifiées. Une case non vide ne prouve pas la calibration.</p>
     <div className="mt-5 overflow-x-auto">
      <table className="w-full min-w-[500px] text-left text-sm">
       <thead><tr className="border-b border-white/15 text-slate-400">
        <th className="px-3 py-3 font-medium">Format</th>
        {[1,2,3,4,5].map(level=><th key={level} className="px-3 py-3 text-center font-medium">Niv. {level}</th>)}
       </tr></thead>
       <tbody>
        {formats.map(fmt=><tr key={fmt} className="border-b border-white/10 last:border-0">
         <th className="px-3 py-4 font-medium">{fmtName(fmt)}</th>
         {[1,2,3,4,5].map(level=>{
          const cell=matrix.find(x=>x.interaction_type===fmt&&x.difficulty===level);
          return <td key={level} className="px-3 py-3 text-center">
           <span className={`inline-flex min-w-10 justify-center rounded-lg px-3 py-2 tabular-nums ${cell?.events?"bg-violet-500/20 text-violet-100":"bg-white/5 text-slate-500"}`}>
            {cell?.events??0}
           </span>
          </td>;
         })}
        </tr>)}
       </tbody>
      </table>
     </div>
    </section>
    {report.owner&&<section className="rounded-2xl border border-white/10 bg-[#151e32] p-5 sm:p-7">
     <h2 className="text-xl font-semibold">Inviter des bêta-testeurs</h2>
     <p className="mt-2 max-w-2xl text-sm text-slate-300">Saisis le pseudo exact d&apos;un joueur existant. L&apos;invitation seule ne déclenche aucune collecte : le joueur doit ouvrir la page de participation et accepter.</p>
     <form onSubmit={e=>void invite(e)} className="mt-5 flex flex-wrap gap-3">
      <input aria-label="Pseudo du joueur" value={pseudo} onChange={e=>setPseudo(e.target.value)}
       placeholder="Pseudo exact du joueur" minLength={2} maxLength={60} required
       className="min-w-[220px] flex-1 rounded-xl border border-white/20 bg-[#0b1020] px-4 py-3 text-sm outline-none focus:border-violet-400"/>
      <button type="submit" disabled={inviting||!pseudo.trim()}
       className="rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold hover:bg-violet-400 disabled:opacity-50">
       {inviting?"Invitation…":"Préparer l’invitation"}
      </button>
     </form>
     {feedback&&<p role="status" className="mt-3 text-sm text-violet-100">{feedback}</p>}
     <p className="mt-4 text-xs text-slate-400">Lien à transmettre : <Link href="/v4-pilot" className="text-violet-200 underline">/v4-pilot</Link> (sur cette prévisualisation uniquement).</p>
     <p className="mt-3 rounded-xl border border-amber-300/25 bg-amber-300/[.06] p-3 text-xs leading-relaxed text-amber-100">
      Accès Vercel protégé : les testeurs externes à ton espace Vercel ont aussi besoin d&apos;un lien temporaire de partage du déploiement ou d&apos;un accès Vercel autorisé.
      Un lien de participation Eurésia seul ne contourne pas la protection de prévisualisation.
     </p>
     <div className="mt-5 space-y-2">
      {report.invitees.length===0?<p className="text-sm text-slate-400">Aucune invitation préparée pour le moment.</p>:
      report.invitees.map(p=><div key={p.username} className="flex justify-between gap-3 rounded-lg border border-white/10 px-4 py-3 text-sm">
       <span>{p.username}</span>
       <span className="text-slate-400">{p.status==="active"?"Accord donné":p.status==="invited"?"En attente d’accord":"Accord retiré"}</span>
      </div>)}
     </div>
    </section>}
    <p className="text-xs text-slate-500">Rapport agrégé privé · {report.eventsTotal} événements bruts · {report.eventsRejected} rejetés · Les XP et classements V0.1 restent inchangés par cette analyse.</p>
   </>}
  </div>
 </main>;
}
