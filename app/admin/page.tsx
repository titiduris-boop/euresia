import {Suspense} from "react";
import Link from "next/link";
import {requireAdminV1} from "@/lib/admin/admin-access-v1";
import {createAdminClient} from "@/lib/supabase/admin";
import {AdminReportsV1} from "@/components/admin/admin-reports-v1";
import {AdminAnalytics, type AdminAnalyticsData} from "@/components/admin/admin-analytics-v1";

export const metadata={title:"Administration — Eurésia",robots:{index:false,follow:false}};

async function AdminContent(){
 const actor=await requireAdminV1();
 const admin=createAdminClient();
 const {data:reports,error}=await admin.from("question_reports_v1")
  .select("id,created_at,category,status,comment,source,release_id,interaction_id")
  .order("created_at",{ascending:false}).limit(200);
 if(error)throw new Error("Impossible de consulter les signalements administrateur");
 const rows=reports??[];
 const {data:stats,error:statsError}=await admin.rpc("admin_analytics_v1");
 if(statsError||!stats)throw new Error("Statistiques administrateur indisponibles");
 const pairs=new Map<string,{release_id:string;interaction_id:string}>();
 for(const r of rows)pairs.set(r.release_id+":"+r.interaction_id,{release_id:r.release_id,interaction_id:r.interaction_id});
 const prompts=new Map<string,string>();
 // Only resolve prompts of existing reports; never request or expose answer keys.
 for(const pair of pairs.values()){
  const {data}=await admin.from("interaction_versions_v2").select("prompt")
   .eq("release_id",pair.release_id).eq("interaction_id",pair.interaction_id).maybeSingle();
  if(data?.prompt)prompts.set(pair.release_id+":"+pair.interaction_id,data.prompt);
 }
 return <main className="min-h-screen bg-gradient-to-b from-violet-500/[0.06] via-background to-background pb-20"><div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-8 sm:py-12">
  <header className="relative overflow-hidden rounded-[28px] border border-violet-500/20 bg-gradient-to-br from-[#10162e] via-[#171735] to-[#302060] p-6 text-white shadow-[0_24px_70px_-45px_rgba(90,57,200,.65)] sm:p-10">
   <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl"/>
   <div className="pointer-events-none absolute bottom-0 right-1/4 h-36 w-36 rounded-full bg-sky-400/10 blur-3xl"/>
   <div className="relative z-10">
    <div className="flex flex-wrap items-center justify-between gap-4">
     <Link className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold transition-colors hover:bg-white/20" href="/jeu">← Retour au jeu</Link>
     <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-200"><span className="h-2 w-2 rounded-full bg-emerald-300"/>Espace sécurisé · {actor.role==="owner"?"Propriétaire":"Administrateur"}</span>
    </div>
    <div className="mt-12 max-w-3xl">
     <p className="text-xs font-semibold uppercase tracking-[0.25em] text-violet-200">Eurésia · Console de pilotage</p>
     <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">Administration<span className="text-violet-300">.</span></h1>
     <p className="mt-4 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">Une vision claire de votre communauté, de l'engagement et de la qualité des questions.</p>
    </div>
    <nav aria-label="Navigation administrateur" className="mt-9 flex flex-wrap gap-2">
     <a href="#statistiques" className="rounded-full border border-white/20 bg-white/15 px-4 py-2 text-sm font-medium transition-colors hover:bg-white/25">Statistiques</a>
     <a href="#signalements" className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium transition-colors hover:bg-white/25">Signalements {rows.filter(r=>r.status==="open").length>0?"· "+rows.filter(r=>r.status==="open").length:""}</a>
    </nav>
   </div>
  </header>
  <AdminAnalytics data={stats as AdminAnalyticsData}/>
  <div className="grid gap-3 sm:grid-cols-3">
   <div className="rounded-2xl border border-border/60 bg-card/85 p-5"><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Signalements récents</p><p className="mt-3 text-3xl font-bold tabular-nums">{rows.length}</p></div>
   <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5"><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">À examiner</p><p className="mt-3 text-3xl font-bold tabular-nums">{rows.filter(r=>r.status==="open").length}</p></div>
   <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5"><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Résolus</p><p className="mt-3 text-3xl font-bold tabular-nums">{rows.filter(r=>r.status==="resolved").length}</p></div>
  </div>
  <AdminReportsV1 reports={rows.map(r=>({...r,prompt:prompts.get(r.release_id+":"+r.interaction_id)??null}))}/>
  <p className="border-t border-border/60 pt-6 text-xs leading-relaxed text-muted-foreground">La modération permet de changer le statut d'un signalement. La modification des questions, des joueurs et des droits sera ajoutée dans des modules distincts avec contrôles d'accès et journalisation.</p>
 </div></main>;
}

export default function AdminPage(){
 return <Suspense fallback={<main className="mx-auto max-w-5xl px-5 py-12"><p role="status">Chargement de l'administration…</p></main>}><AdminContent/></Suspense>;
}
