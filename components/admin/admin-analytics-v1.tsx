export type AdminAnalyticsData={registered:number;profiles:number;new_7d:number;new_30d:number;active_today:number;active_7d:number;active_30d:number;attempts_total:number;mission_completed:number;daily_started:number;daily_completed:number;duels_total:number;duels_completed:number;reports_open:number;reports_total:number;retention_d1:number|null;retention_d7:number|null;retention_d1_base:number;retention_d7_base:number;retention_d1_returned:number;retention_d7_returned:number;mission_abandoned_24h:number;mission_eligible_24h:number;difficulty_success:Array<{level:number;answers:number;correct:number;rate:number}>;daily:Array<{day:string;active:number;signups:number;answers:number}>};

const compact=(value:number)=>new Intl.NumberFormat("fr-FR").format(value);
function Metric({label,value,note}:{label:string;value:string|number;note:string}){
 return <div className="min-w-0 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
  <p className="text-xs font-medium text-muted-foreground">{label}</p>
  <p className="mt-2 break-words text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{typeof value==="number"?compact(value):value}</p>
  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{note}</p>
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
 return <section id="statistiques" aria-labelledby="statistics-title" className="scroll-mt-6 space-y-4">
  <div className="flex flex-wrap items-end justify-between gap-3">
   <div><h2 id="statistics-title" className="text-xl font-semibold tracking-tight">Statistiques</h2><p className="mt-1 text-xs text-muted-foreground">Audience et engagement</p></div>
   <span className="text-[11px] text-muted-foreground">Données Supabase · UTC</span>
  </div>
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{metrics.map(([label,value,note])=><Metric key={label} label={label} value={value} note={note}/>)}</div>
  <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
   <div className="min-w-0 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5">
    <div className="mb-4"><p className="text-xs font-semibold uppercase tracking-wider text-violet-300">Tendance · 30 jours</p><h3 className="mt-1 text-sm font-semibold">Joueurs actifs chaque jour</h3><p className="mt-1 text-xs text-muted-foreground">Réponse, mission ou défi démarré · comptes distincts</p></div>
    <div className="relative">
     <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-1"><div className="border-t border-dashed border-white/10"/><div className="border-t border-dashed border-white/10"/><div className="border-t border-white/10"/></div>
     <div className="relative flex h-40 items-end gap-1 pb-1" role="group" aria-label="Activité quotidienne sur 30 jours">
      {data.daily.map((d,i)=><div key={d.day} tabIndex={0} aria-label={d.day+" : "+compact(d.active)+" joueurs actifs"} className="group relative flex h-full min-w-0 flex-1 items-end rounded-sm">
       <div aria-hidden="true" className={"mx-auto w-full max-w-3 rounded-t-sm "+(d.active===0?"bg-slate-500/60":"bg-gradient-to-t from-violet-500 to-blue-400")} style={{height:d.active===0?"2px":Math.max(2,d.active/max*100)+"%"}}/>
       <span role="tooltip" className={"pointer-events-none absolute top-0 z-10 hidden w-max max-w-[180px] rounded-md border border-white/15 bg-slate-950 px-2 py-1.5 text-[11px] text-slate-100 shadow-lg group-hover:block group-focus-visible:block "+(i<data.daily.length/2?"left-0":"right-0")}>{d.day} · {compact(d.active)} joueurs</span>
      </div>)}
     </div>
    </div>
    <div className="mt-2 flex justify-between text-[11px] text-muted-foreground"><span>{data.daily[0]?.day}</span><span>{data.daily.at(-1)?.day}</span></div>
    <details className="mt-4 border-t border-white/10 pt-3"><summary className="cursor-pointer rounded-sm text-xs font-medium">Consulter les données quotidiennes</summary><div className="mt-3 max-h-64 overflow-auto"><table className="w-full text-xs"><thead><tr className="text-left text-muted-foreground"><th scope="col" className="py-2">Date</th><th scope="col">Actifs</th><th scope="col">Inscrits</th><th scope="col">Réponses</th></tr></thead><tbody>{data.daily.map(d=><tr key={d.day} className="border-t border-border/50"><td className="py-2">{d.day}</td><td>{d.active}</td><td>{d.signups}</td><td>{d.answers}</td></tr>)}</tbody></table></div></details>
   </div>
   <div className="space-y-3">
    <div className="min-w-0 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4"><p className="text-xs font-semibold uppercase tracking-wider text-violet-300">Rétention · J+1</p><p className="mt-2 text-2xl font-semibold tabular-nums">{data.retention_d1===null?"—":data.retention_d1+" %"}</p><p className="mt-1 text-xs text-muted-foreground">{data.retention_d1_returned} retours sur {data.retention_d1_base} joueurs éligibles</p></div>
    <div className="min-w-0 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4"><p className="text-xs font-semibold uppercase tracking-wider text-violet-300">Rétention · J+7</p><p className="mt-2 text-2xl font-semibold tabular-nums">{data.retention_d7===null?"—":data.retention_d7+" %"}</p><p className="mt-1 text-xs text-muted-foreground">{data.retention_d7_returned} retours sur {data.retention_d7_base} joueurs éligibles</p></div>
    <p className="text-[11px] leading-5 text-muted-foreground">Rétention : activité exactement à J+1 ou J+7, sur les cohortes inscrites dans les 30 derniers jours et assez anciennes pour être mesurées. Les cohortes J+1 et J+7 peuvent différer.</p>
   </div>
  </div>
  <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
   <div className="min-w-0 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5"><p className="text-xs font-semibold uppercase tracking-wider text-violet-300">Qualité de l&apos;expérience</p><h3 className="mt-1 text-sm font-semibold">Missions inachevées</h3><p className="mt-3 text-3xl font-semibold tabular-nums">{data.mission_abandoned_24h}</p><p className="mt-2 text-xs text-muted-foreground">Missions inachevées depuis plus de 24 h, sur {data.mission_eligible_24h} missions suffisamment anciennes.</p><p className="mt-2 text-[11px] text-muted-foreground">Indicateur d&apos;inactivité, pas une déclaration d&apos;abandon.</p></div>
   <div className="min-w-0 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5"><p className="text-xs font-semibold uppercase tracking-wider text-violet-300">Calibrage des questions</p><h3 className="mt-1 text-sm font-semibold">Réussite par difficulté</h3>{data.difficulty_success.length===0&&<p className="mt-3 text-xs text-muted-foreground">Aucune réponse enregistrée par difficulté.</p>}<div className="mt-4 space-y-3">{data.difficulty_success.map(d=><div key={d.level}><div className="mb-1.5 flex items-center justify-between gap-2 text-xs"><span className="font-medium">Niveau {d.level}</span><span className="font-semibold tabular-nums">{d.rate} % <span className="font-normal text-muted-foreground">· {d.answers} réponses</span></span></div><div role="meter" aria-label={"Réussite niveau "+d.level} aria-valuenow={d.rate} aria-valuemin={0} aria-valuemax={100} className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-r from-violet-600 to-sky-400" style={{width:Math.max(0,Math.min(100,d.rate))+"%"}}/></div></div>)}</div><p className="mt-3 text-[11px] text-muted-foreground">Difficulté enregistrée au moment de chaque réponse.</p></div>
  </div>
 </section>;
}
