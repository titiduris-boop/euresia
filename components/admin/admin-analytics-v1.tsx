export type AdminAnalyticsData={registered:number;profiles:number;new_7d:number;new_30d:number;active_today:number;active_7d:number;active_30d:number;attempts_total:number;mission_completed:number;daily_started:number;daily_completed:number;duels_total:number;duels_completed:number;reports_open:number;reports_total:number;daily:Array<{day:string;active:number;signups:number;answers:number}>};
export function AdminAnalytics({data}:{data:AdminAnalyticsData}){
 const cards=[["Comptes créés",data.registered],["Actifs aujourd'hui",data.active_today],["Actifs 7 jours",data.active_7d],["Actifs 30 jours",data.active_30d],["Inscriptions 7 jours",data.new_7d],["Inscriptions 30 jours",data.new_30d],["Réponses",data.attempts_total],["Missions terminées",data.mission_completed],["Défis lancés",data.daily_started],["Défis terminés",data.daily_completed],["Duels créés",data.duels_total],["Duels terminés",data.duels_completed]] as const;
 const max=Math.max(1,...data.daily.map(d=>d.active));
 return <section className="space-y-5">
 <h2 className="text-2xl font-bold">Statistiques des joueurs</h2>
 <p className="text-sm text-muted-foreground">Joueurs actifs = compte ayant répondu à une question, commencé une mission ou démarré un défi. Jours en UTC. Les comptes sont dédupliqués dans chaque période.</p>
 <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{cards.map(([label,value])=><div className="rounded-lg border p-4" key={label}><p className="text-sm text-muted-foreground">{label}</p><p className="text-3xl font-bold tabular-nums">{value.toLocaleString("fr-FR")}</p></div>)}</div>
 <div className="rounded-lg border p-5 space-y-3">
 <h3 className="font-bold">Joueurs actifs chaque jour — 30 jours</h3>
 <div className="flex h-44 items-end gap-1">{data.daily.map(d=><div title={d.day+" : "+d.active+" actifs"} key={d.day} className="flex-1 bg-primary" style={{height:Math.max(2,100*d.active/max)+"%"}}/>)}</div>
 <p className="flex justify-between text-xs text-muted-foreground"><span>{data.daily[0]?.day}</span><span>{data.daily.at(-1)?.day}</span></p>
 <details><summary className="cursor-pointer">Afficher les valeurs quotidiennes</summary><table className="mt-3 w-full text-sm"><thead><tr><th>Date</th><th>Actifs</th><th>Inscriptions</th><th>Réponses</th></tr></thead><tbody>{data.daily.map(d=><tr key={d.day} className="border-t text-center"><td>{d.day}</td><td>{d.active}</td><td>{d.signups}</td><td>{d.answers}</td></tr>)}</tbody></table></details>
 </div></section>
}
