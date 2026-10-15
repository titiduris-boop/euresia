export type AdminAnalyticsData={registered:number;profiles:number;new_7d:number;new_30d:number;active_today:number;active_7d:number;active_30d:number;attempts_total:number;mission_completed:number;daily_started:number;daily_completed:number;duels_total:number;duels_completed:number;reports_open:number;reports_total:number;retention_d1:number|null;retention_d7:number|null;retention_d1_base:number;retention_d7_base:number;retention_d1_returned:number;retention_d7_returned:number;mission_abandoned_24h:number;mission_eligible_24h:number;difficulty_success:Array<{level:number;answers:number;correct:number;rate:number}>;daily:Array<{day:string;active:number;signups:number;answers:number}>};

const compact=(value:number)=>new Intl.NumberFormat("fr-FR").format(value);
function Metric({label,value,note,accent=false}:{label:string;value:string|number;note:string;accent?:boolean}){
 return <div className={"relative overflow-hidden rounded-2xl border p-5 transition-colors "+(accent?"border-violet-500/30 bg-gradient-to-br from-violet-500/15 via-card to-card":"border-border/60 bg-card/85")}>
  <span className="absolute right-4 top-4 h-2 w-2 rounded-full bg-violet-400/60"/>
  <p className="pr-6 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
  <p className="mt-4 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">{typeof value==="number"?compact(value):value}</p>
  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{note}</p>
 </div>;
}
export function AdminAnalytics({data}:{data:AdminAnalyticsData}){
 const max=Math.max(1,...data.daily.map(d=>d.active));
 const metrics=[
  ["Comptes créés",data.registered,"Total des comptes authentifiés"],
  ["Actifs aujourd'hui",data.active_today,"Joueurs distincts · UTC"],
  ["Actifs sur 7 jours",data.active_7d,"Joueurs distincts · 7 jours"],
  ["Actifs sur 30 jours",data.active_30d,"Joueurs distincts · 30 jours"],
  ["Inscriptions · 7 j",data.new_7d,"Nouveaux comptes"],
  ["Inscriptions · 30 j",data.new_30d,"Nouveaux comptes"],
  ["Réponses",data.attempts_total,"Depuis le lancement"],
  ["Missions terminées",data.mission_completed,"Toutes périodes"],
  ["Défis lancés",data.daily_started,"Participations enregistrées"],
  ["Défis terminés",data.daily_completed,"Participations achevées"],
  ["Duels créés",data.duels_total,"Toutes périodes"],
  ["Duels terminés",data.duels_completed,"Toutes périodes"]
 ] as const;
 return <section id="statistiques" className="space-y-7">
  <div className="flex flex-wrap items-end justify-between gap-3">
   <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-500">Audience & engagement</p><h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Vue d'ensemble</h2></div>
   <span className="rounded-full border border-border/60 bg-card px-3 py-1.5 text-xs text-muted-foreground">Données Supabase · UTC</span>
  </div>
  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(([label,value,note],i)=><Metric key={label} label={label} value={value} note={note} accent={i<4}/>)}</div>
  <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
   <div className="rounded-2xl border border-border/60 bg-card/85 p-5 sm:p-7">
    <div className="mb-6"><p className="text-xs font-semibold uppercase tracking-wider text-violet-500">Tendance · 30 jours</p><h3 className="mt-2 text-xl font-bold">Joueurs actifs chaque jour</h3><p className="mt-1 text-xs text-muted-foreground">Réponse, mission ou défi démarré · comptes distincts</p></div>
    <div className="flex h-48 items-end gap-1.5 border-b border-border/60 pb-1" role="img" aria-label="Histogramme de l'activité quotidienne sur 30 jours">
     {data.daily.map(d=><div key={d.day} title={d.day+" · "+d.active+" joueurs"} className="group relative flex h-full flex-1 items-end"><div className="w-full rounded-t-sm bg-gradient-to-t from-violet-600 to-sky-400 transition-opacity group-hover:opacity-70" style={{height:Math.max(2,d.active/max*100)+"%"}}/></div>)}
    </div>
    <div className="mt-3 flex justify-between text-xs text-muted-foreground"><span>{data.daily[0]?.day}</span><span>{data.daily.at(-1)?.day}</span></div>
    <details className="mt-5 rounded-xl border border-border/60 p-3"><summary className="cursor-pointer text-sm font-medium">Consulter les données quotidiennes</summary><div className="mt-3 max-h-64 overflow-auto"><table className="w-full text-sm"><thead><tr className="text-left text-muted-foreground"><th className="py-2">Date</th><th>Actifs</th><th>Inscrits</th><th>Réponses</th></tr></thead><tbody>{data.daily.map(d=><tr key={d.day} className="border-t border-border/50"><td className="py-2">{d.day}</td><td>{d.active}</td><td>{d.signups}</td><td>{d.answers}</td></tr>)}</tbody></table></div></details>
   </div>
   <div className="space-y-3">
    <div className="rounded-2xl border border-border/60 bg-card/85 p-5"><p className="text-xs font-semibold uppercase tracking-wider text-violet-500">Rétention · J+1</p><p className="mt-3 text-4xl font-bold tabular-nums">{data.retention_d1===null?"—":data.retention_d1+" %"}</p><p className="mt-2 text-sm text-muted-foreground">{data.retention_d1_returned} retours / {data.retention_d1_base} inscrits éligibles</p></div>
    <div className="rounded-2xl border border-border/60 bg-card/85 p-5"><p className="text-xs font-semibold uppercase tracking-wider text-violet-500">Rétention · J+7</p><p className="mt-3 text-4xl font-bold tabular-nums">{data.retention_d7===null?"—":data.retention_d7+" %"}</p><p className="mt-2 text-sm text-muted-foreground">{data.retention_d7_returned} retours / {data.retention_d7_base} inscrits éligibles</p></div>
    <p className="px-2 text-xs leading-relaxed text-muted-foreground">Rétention : activité exactement à J+1 ou J+7, sur les cohortes inscrites dans les 30 derniers jours et assez anciennes pour être mesurées.</p>
   </div>
  </div>
  <div className="grid gap-5 xl:grid-cols-[1fr_1.4fr]">
   <div className="rounded-2xl border border-border/60 bg-card/85 p-6"><p className="text-xs font-semibold uppercase tracking-wider text-violet-500">Qualité de l'expérience</p><h3 className="mt-2 text-xl font-bold">Missions en attente</h3><p className="mt-5 text-5xl font-bold tabular-nums">{data.mission_abandoned_24h}</p><p className="mt-3 text-sm text-muted-foreground">Missions inachevées depuis plus de 24 h, sur {data.mission_eligible_24h} missions suffisamment anciennes.</p><p className="mt-3 text-xs text-muted-foreground">Indicateur d'inactivité, pas une déclaration d'abandon.</p></div>
   <div className="rounded-2xl border border-border/60 bg-card/85 p-6"><p className="text-xs font-semibold uppercase tracking-wider text-violet-500">Calibrage des questions</p><h3 className="mt-2 text-xl font-bold">Réussite par difficulté</h3><div className="mt-5 space-y-4">{data.difficulty_success.map(d=><div key={d.level}><div className="mb-1.5 flex items-center justify-between gap-2 text-sm"><span className="font-medium">Niveau {d.level}</span><span className="font-semibold tabular-nums">{d.rate} % <span className="font-normal text-muted-foreground">· {d.answers} réponses</span></span></div><div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-r from-violet-600 to-sky-400" style={{width:Math.max(0,Math.min(100,d.rate))+"%"}}/></div></div>)}</div><p className="mt-4 text-xs text-muted-foreground">Difficulté enregistrée au moment de chaque réponse.</p></div>
  </div>
 </section>;
}
