import {interpretScoringStageV493} from "@/lib/admin/scoring-interpretation-v4-9-3";
import type {ScenarioResultV492, StageV492} from "@/lib/admin/scoring-comparison-v4-9-2";

/** V4.9.3: visual evidence context; no score computation, database client or writes. */
export function ScoringInterpretationV493({
  scenario,stage,scope,
}: {scenario: ScenarioResultV492;stage: StageV492;scope: string}) {
  const info = interpretScoringStageV493(scenario,stage,scope);
  const percent = (100 * info.distinctRatio).toFixed(0);
  const domainNames = info.observedDomainNames.map(d => d === "Geographie" ? "Géographie" : d === "Economie" ? "Économie" : d);
  const metrics = [
    {name:"Domaines explorés",value:`${info.observedDomains} / ${info.expectedDomains}`,detail:"Aucun niveau ajouté aux inconnus"},
    {name:"Notions distinctes",value:String(info.distinctKnowledge),detail:"Sur l'ensemble du parcours simulé"},
    {name:"Réponses répétées",value:`${info.repeatedAnswers} / ${info.totalAnswers}`,detail:"Répétitions de notions déjà vues"},
    {name:"Diversité observée",value:`${percent} %`,detail:"Ratio de notions distinctes / réponses"},
  ];
  return <section aria-labelledby="v493-heading" className="space-y-5 rounded-[28px] border border-violet-300/20 bg-[#101b33] p-4 shadow-[0_20px_55px_-38px_rgba(115,89,232,0.45)] sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[.15em] text-violet-300">V4.9.3 &middot; Interpr&eacute;tation des preuves</p>
        <h2 id="v493-heading" className="mt-1 text-xl font-bold text-white">Un score ne raconte pas toute l&apos;histoire.</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Avant d&apos;interpr&eacute;ter un niveau, regardons la couverture, la diversit&eacute; des notions et les reprises.</p>
      </div>
      <span className="rounded-full border border-violet-200/20 bg-violet-200/10 px-3 py-1.5 text-xs font-semibold text-violet-200">Estimations non calibr&eacute;es</span>
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {metrics.map(m=><div key={m.name} className="min-w-0 rounded-2xl border border-white/10 bg-white/[.035] p-3.5 sm:p-4">
        <p className="text-xs text-slate-400">{m.name}</p>
        <p className="mt-2 text-2xl font-semibold tabular-nums text-white sm:text-[28px]">{m.value}</p>
        <p className="mt-1 text-[11px] leading-5 text-slate-400">{m.detail}</p>
      </div>)}
    </div>
    <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="rounded-2xl border border-white/10 bg-[#0b1429] p-4">
        <p className="text-xs font-semibold text-slate-200">Couverture des sept domaines</p>
        <div className="mt-3 grid grid-cols-7 gap-1.5" role="img" aria-label={`${info.observedDomains} domaine(s) exploré(s) sur ${info.expectedDomains}`}>
          {Array.from({length: info.expectedDomains},(_,i)=><span key={i} aria-hidden="true" className={`h-2.5 rounded-full ${i < info.observedDomains ? "bg-violet-400" : "bg-white/10"}`}/>)}
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-400">{domainNames.length ? `Explorés : ${domainNames.join(" · ")}` : "Aucun domaine exploré"}</p>
        <p className="mt-2 text-xs leading-5 text-slate-400">{info.scope === "domaine_non_observe" ? `La rubrique ${info.selectedDomain} est encore inconnue.` : "Les scores globaux concernent les domaines observés ; les calculs diffèrent selon les modèles."}</p>
      </div>
      <div className="rounded-2xl border border-violet-300/15 bg-violet-300/[.045] p-4">
        <p className="text-sm font-semibold text-violet-100">{info.headline}</p>
        <p className="mt-2 text-sm leading-6 text-slate-300">{info.description}</p>
        <p className="mt-2 text-xs leading-5 text-violet-200">Prochaine &eacute;tape : {info.nextStep}</p>
        {info.missionRepeatedKnowledge > 0 && <p className="mt-3 text-xs text-slate-400">Cette mission reprend {info.missionRepeatedKnowledge} notion(s) d&eacute;j&agrave; rencontr&eacute;e(s).</p>}
      </div>
    </div>
    <p className="border-t border-white/10 pt-4 text-xs leading-6 text-slate-400"><strong className="text-slate-200">Comment lire les pourcentages ci-dessous :</strong> chaque moteur poss&egrave;de son propre indice interne. 66 % chez C4 ne signifie ni 66 % de bonnes r&eacute;ponses pr&eacute;vues ni 66 % de certitude statistique. Les indices ne sont <strong className="text-slate-200">pas comparables entre mod&egrave;les</strong>. La diversit&eacute; des identifiants de notions ne garantit pas leur ind&eacute;pendance statistique.</p>
  </section>;
}
