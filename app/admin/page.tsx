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
 return <main className="mx-auto max-w-5xl space-y-7 px-5 py-12">
  <header className="space-y-2">
   <Link className="text-sm underline" href="/jeu">← Retour au jeu</Link>
   <h1 className="text-3xl font-bold">Administration Eurésia</h1>
   <p className="text-sm text-muted-foreground">Accès réservé aux administrateurs · rôle : {actor.role}</p>
  </header>
  <AdminAnalytics data={stats as AdminAnalyticsData}/>
  <div className="grid gap-3 sm:grid-cols-3">
   <div className="rounded-control border border-card-border p-4"><p className="text-sm text-muted-foreground">Signalements récents</p><p className="text-3xl font-bold">{rows.length}</p></div>
   <div className="rounded-control border border-card-border p-4"><p className="text-sm text-muted-foreground">À examiner</p><p className="text-3xl font-bold">{rows.filter(r=>r.status==="open").length}</p></div>
   <div className="rounded-control border border-card-border p-4"><p className="text-sm text-muted-foreground">Résolus</p><p className="text-3xl font-bold">{rows.filter(r=>r.status==="resolved").length}</p></div>
  </div>
  <AdminReportsV1 reports={rows.map(r=>({...r,prompt:prompts.get(r.release_id+":"+r.interaction_id)??null}))}/>
  <p className="text-sm text-muted-foreground">La modération permet de changer le statut d'un signalement. La modification des questions, des joueurs et des droits sera ajoutée dans des modules distincts avec contrôles d'accès et journalisation.</p>
 </main>;
}

export default function AdminPage(){
 return <Suspense fallback={<main className="mx-auto max-w-5xl px-5 py-12"><p role="status">Chargement de l'administration…</p></main>}><AdminContent/></Suspense>;
}
