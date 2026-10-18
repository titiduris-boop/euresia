import {Suspense} from "react";
import Link from "next/link";
import {EuresiaBrand} from "@/components/brand/euresia-brand";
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
 return <main className="dark min-h-screen bg-[#0c101b] text-foreground [color-scheme:dark] [&_:focus-visible]:outline [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-violet-400"><div className="mx-auto max-w-6xl space-y-6 px-4 py-5 sm:px-6 sm:py-6">
  <header className="rounded-2xl border border-white/10 bg-gradient-to-r from-[#171a30] to-[#121a2b] p-5 sm:p-6">
   <div className="flex flex-wrap items-center justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3">
     <EuresiaBrand variant="emblem" eager className="shrink-0"/>
     <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Administration</h1>
    </div>
    <div className="flex flex-wrap items-center gap-3">
     <span className="rounded-md border border-violet-400/20 bg-violet-400/10 px-2.5 py-1 text-xs font-medium text-violet-200">{actor.role==="owner"?"Propriétaire":"Administrateur"}</span>
     <Link className="rounded-md px-2 py-2 text-xs text-slate-300 transition-colors hover:bg-white/5 hover:text-white" href="/jeu">← Retour au jeu</Link>
    </div>
   </div>
   <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
    <p className="text-sm leading-relaxed text-slate-300">Pilotez les joueurs, la qualité des questions et les signalements.</p>
    <nav aria-label="Navigation administrateur" className="flex gap-1 text-xs font-medium">
     <a href="#statistiques" className="rounded-lg bg-violet-400/10 px-3 py-2 text-violet-200 transition-colors hover:bg-violet-400/20">Statistiques</a>
     <Link href="/admin/v4-lab" className="rounded-lg px-3 py-2 text-slate-300 transition-colors hover:bg-white/5 hover:text-white">Laboratoire V4</Link>
     <a href="#signalements" className="rounded-lg px-3 py-2 text-slate-300 transition-colors hover:bg-white/5 hover:text-white">Signalements{rows.some(r=>r.status==="open")?" · "+rows.filter(r=>r.status==="open").length:""}</a>
    </nav>
   </div>
  </header>
  <AdminAnalytics data={stats as AdminAnalyticsData}/>
  <AdminReportsV1 reports={rows.map(r=>({...r,prompt:prompts.get(r.release_id+":"+r.interaction_id)??null}))}/>
  <p className="border-t border-white/10 pt-4 text-xs leading-relaxed text-muted-foreground">La modération permet de changer le statut d&apos;un signalement. La modification des questions, des joueurs et des droits sera ajoutée dans des modules distincts avec contrôles d&apos;accès et journalisation.</p>
 </div></main>;
}

export default function AdminPage(){
 return <Suspense fallback={<main className="mx-auto max-w-5xl px-5 py-12"><p role="status">Chargement de l&apos;administration…</p></main>}><AdminContent/></Suspense>;
}
