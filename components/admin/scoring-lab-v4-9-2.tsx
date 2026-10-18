"use client";

import {useState, type ChangeEvent} from "react";
import Link from "next/link";
import {ScoringInterpretationV493} from "@/components/admin/scoring-interpretation-v4-9-3";
import type {
  ModelIdV492, RatingMetricV492, ScenarioResultV492, ScoringLabDataV492,
  StageV492,
} from "@/lib/admin/scoring-comparison-v4-9-2";

const MODELS: ReadonlyArray<{
  id: ModelIdV492;
  title: string;
  subtitle: string;
  bar: string;
  line: string;
  border: string;
}> = [
  {id: "v01",title: "KR V0.1",subtitle: "Moteur actuel",bar: "bg-slate-400",line: "#a9b5cb",border: "border-slate-400/20"},
  {id: "c3",title: "V4 Candidate 3",subtitle: "Connaissances distinctes",bar: "bg-cyan-400",line: "#4dd7ed",border: "border-cyan-400/20"},
  {id: "c4",title: "Candidate 4",subtitle: "Elo contextualis\u00e9 prot\u00e9g\u00e9",bar: "bg-violet-400",line: "#a88afa",border: "border-violet-400/30"},
  {id: "v491",title: "V4.9.1 Stabilit\u00e9",subtitle: "R\u00e9p\u00e9titions + plafond",bar: "bg-emerald-400",line: "#57e1ad",border: "border-emerald-400/30"},
];

function reading(stage: StageV492, id: ModelIdV492, scope: string): RatingMetricV492 | null {
  return scope === "global" ? stage.models[id].global : stage.models[id].domains[scope] ?? null;
}
function signed(n: number | null): string {
  if (n === null) return "Pas de delta";
  const rounded = Math.round(n * 100) / 100;
  if (rounded === 0) return "Stable";
  return `${rounded > 0 ? "+" : ""}${rounded.toFixed(2)} points`;
}
function delta(after: RatingMetricV492 | null, before: RatingMetricV492 | null): number | null {
  return before && after ? after.score - before.score : null;
}

function ProgressPlot({scenario,scope,selected}:{scenario: ScenarioResultV492;scope: string;selected: number}) {
  const last = Math.max(1,scenario.stages.length - 1);
  const x = (index: number) => 42 + index / last * 560;
  const y = (score: number) => 146 - score / 1000 * 124;
  return <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0b142a] p-4 sm:p-5">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h3 className="text-sm font-semibold text-slate-100">Trajectoires du niveau estim&eacute;</h3>
      <p className="text-xs text-slate-400">Missions simul&eacute;es &middot; &eacute;chelle 0&ndash;1000</p>
    </div>
    <svg viewBox="0 0 640 177" role="img" aria-label={"Comparaison des estimations sur les missions simul\u00e9es"} className="mt-3 h-auto w-full">
      {[0,500,1000].map((tick) => <g key={tick}>
        <line x1="42" x2="602" y1={y(tick)} y2={y(tick)} stroke="#93a1c5" strokeOpacity="0.15" strokeDasharray="4 5"/>
        <text x="32" y={y(tick) + 4} textAnchor="end" fontSize="11" fill="#98a6c5">{tick}</text>
      </g>)}
      <line x1={x(selected)} x2={x(selected)} y1="14" y2="151" stroke="#c5b5ff" strokeWidth="1.5" strokeDasharray="5 4" strokeOpacity="0.8"/>
      {MODELS.map(m => {
        const points = scenario.stages.map((stage,index) => {
          const score = reading(stage,m.id,scope)?.score;
          return score === undefined ? null : {index,score};
        }).filter((point): point is {index:number;score:number} => point !== null);
        const route = points.map((p,index) => `${index === 0 ? "M" : "L"}${x(p.index).toFixed(2)} ${y(p.score).toFixed(2)}`).join(" ");
        const current = reading(scenario.stages[selected],m.id,scope);
        return <g key={m.id}>
          {route && <path d={route} fill="none" stroke={m.line} strokeWidth="2.8" strokeDasharray={m.id === "v491" ? "7 5" : undefined} strokeLinejoin="round" strokeLinecap="round"/>}
          {current && <circle cx={x(selected)} cy={y(current.score)} r="4.6" fill={m.line} stroke="#0b142a" strokeWidth="2"/>}
        </g>;
      })}
      <text x="42" y="169" fontSize="11" fill="#98a6c5">D&eacute;but</text>
      <text x="602" y="169" fontSize="11" textAnchor="end" fill="#98a6c5">Fin</text>
    </svg>
    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
      {MODELS.map(m => <div key={m.id} className="flex items-center gap-2 text-xs text-slate-300">
        <span className={`h-2 w-2 rounded-full ${m.bar}`}/>{m.title}
      </div>)}
    </div>
  </div>;
}

function ModelCard({id,current,previous,scope}:{id: ModelIdV492;current: StageV492;previous: StageV492;scope: string}) {
  const model = MODELS.find(m => m.id === id);
  if (!model) return null;
  const now = reading(current,id,scope);
  const before = reading(previous,id,scope);
  const change = delta(now,before);
  const reliability = now ? Math.round(now.reliability * 100) : 0;
  const provisional = !now || now.reliability < .35;
  return <article className={`min-w-0 rounded-[26px] border bg-[#141d34]/90 p-4 shadow-[0_16px_44px_-28px_rgba(0,0,0,0.7)] sm:p-5 ${model.border}`}>
    <div className="flex items-start justify-between gap-2">
      <div>
        <h3 className="text-sm font-semibold text-white">{model.title}</h3>
        <p className="mt-1 text-xs text-slate-400">{model.subtitle}</p>
      </div>
      <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${model.bar}`} aria-hidden="true"/>
    </div>
    <div className="mt-7 flex items-baseline gap-1.5">
      <strong className="text-3xl font-semibold tracking-tight text-white tabular-nums sm:text-[34px]">{now ? now.score.toFixed(1) : "\u2014"}</strong>
      {now && <span className="text-xs text-slate-500">/ 1000</span>}
    </div>
    <p className={`mt-2 text-xs font-semibold ${change !== null && change < 0 ? "text-amber-300" : "text-slate-300"}`}>
      {change === null && now && !before ? "Première estimation" : signed(change)} <span className="font-normal text-slate-500">sur la mission</span>
    </p>
    <div className="mt-5 flex justify-between gap-2 text-xs text-slate-400"><span>Indice interne du mod&egrave;le</span><span className="tabular-nums">{reliability} %</span></div>
    <div role="progressbar" aria-label={`Fiabilit\u00e9 ${model.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={reliability} className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
      <div className={`h-full rounded-full ${model.bar}`} style={{width:`${reliability}%`}}/>
    </div>
    <p className="mt-3 text-[11px] leading-relaxed text-slate-400">{provisional ? "Estimation peu fiable : r\u00e9sultat exploratoire uniquement." : "Fiabilit\u00e9 indicative, non calibr\u00e9e statistiquement."}</p>
  </article>;
}

export function ScoringLabV492({data}:{data:ScoringLabDataV492}) {
  const [scenarioId,setScenarioId] = useState(data.scenarios[0]?.id ?? "");
  const [stepChoice,setStepChoice] = useState(1);
  const [scope,setScope] = useState("global");
  const scenario = data.scenarios.find(s => s.id === scenarioId) ?? data.scenarios[0];
  if (!scenario) return <p className="p-8 text-slate-100">Aucun sc&eacute;nario disponible.</p>;
  const step = Math.min(Math.max(1,stepChoice),scenario.stages.length - 1);
  const current = scenario.stages[step];
  const previous = scenario.stages[step-1];
  const mission = current.mission;
  const scopeLabel = scope === "global" ? "Vue globale observ\u00e9e" : scope;
  const newKnowledge = current.distinctKnowledge - previous.distinctKnowledge;
  const sameSource = "Les quatre calculs exploitent le m\u00eame lot de r\u00e9ponses fictives, jamais des donn\u00e9es personnelles.";
  const c4Before = reading(previous,"c4",scope);
  const c4After = reading(current,"c4",scope);
  const stableBefore = reading(previous,"v491",scope);
  const stableAfter = reading(current,"v491",scope);
  const guardedDelta = delta(c4After,c4Before);
  const stableDelta = delta(stableAfter,stableBefore);
  return <main className="dark min-h-screen bg-[#090e1d] text-slate-100 [color-scheme:dark] [&_:focus-visible]:outline [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-violet-300">
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_65%_-10%,rgba(116,82,241,0.19),transparent_46%),radial-gradient(ellipse_at_3%_40%,rgba(32,95,174,0.12),transparent_42%)]"/>
    <div className="relative mx-auto w-full max-w-[1240px] space-y-6 px-4 py-6 sm:px-7 sm:py-9">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-violet-300">Eur&eacute;sia &middot; Laboratoire V4.9.2</p>
            <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-medium text-emerald-200">Simulation en lecture seule</span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">Comprendre le score.</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-300">Quatre mod&egrave;les. Les m&ecirc;mes r&eacute;ponses. Des estimations qui &eacute;voluent diff&eacute;remment &agrave; chaque mission.</p>
        </div>
        <nav aria-label="Navigation du laboratoire" className="flex flex-wrap gap-2 text-xs font-medium">
          <Link href="/admin/v4-lab" className="rounded-xl border border-white/15 px-3 py-2.5 text-slate-300 transition hover:bg-white/5 hover:text-white">&larr; Laboratoire V4</Link>
          <Link href="/admin/v4-lab/mission?mode=real" className="rounded-xl border border-violet-300/25 bg-violet-300/10 px-3 py-2.5 text-violet-100 transition hover:bg-violet-300/20">Missions r&eacute;elles V4.8 &#8599;</Link>
        </nav>
      </header>

      <section aria-label={"Pr\u00e9cautions"} className="rounded-2xl border border-amber-300/20 bg-amber-300/[.055] px-4 py-3.5 text-xs leading-relaxed text-amber-100/90 sm:px-5">
        <strong>Important :</strong> cette page ne lit aucune mission de joueur. Les &laquo; avant / apr&egrave;s &raquo; sont des instantan&eacute;s <strong>recalcul&eacute;s sur des r&eacute;ponses synth&eacute;tiques</strong>, pas des KR historiques. Le prior V0.1 (300) et le prior C4 (500) sont diff&eacute;rents : comparer les trajectoires, pas les rangs bruts.
      </section>

      <section className="rounded-[28px] border border-white/10 bg-[#111a30]/85 p-4 sm:p-6" aria-label={"Param\u00e8tres de la simulation"}>
        <div className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
          <div>
            <label htmlFor="scoring-scenario" className="text-xs font-bold uppercase tracking-[.1em] text-slate-400">Choisir un profil synth&eacute;tique</label>
            <select id="scoring-scenario" className="mt-2 min-h-12 w-full rounded-xl border border-white/15 bg-[#0b1429] px-4 text-sm font-semibold text-white focus-visible:ring-2 focus-visible:ring-violet-400" value={scenario.id} onChange={(e: ChangeEvent<HTMLSelectElement>) => {setScenarioId(e.target.value);setStepChoice(1);setScope("global");}}>
              {data.scenarios.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">{scenario.description} &middot; {scenario.totalAnswers} r&eacute;ponses &middot; {scenario.stages.length-1} missions.</p>
          </div>
          <div>
            <label htmlFor="scoring-scope" className="text-xs font-bold uppercase tracking-[.1em] text-slate-400">Niveau observ&eacute;</label>
            <select id="scoring-scope" className="mt-2 min-h-12 w-full rounded-xl border border-white/15 bg-[#0b1429] px-4 text-sm font-semibold text-white focus-visible:ring-2 focus-visible:ring-violet-400" value={scope} onChange={(e: ChangeEvent<HTMLSelectElement>)=>setScope(e.target.value)}>
              <option value="global">Global (domaines explor&eacute;s)</option>
              {scenario.domains.map(domain => <option key={domain} value={domain}>{domain}</option>)}
            </select>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">Aucun niveau fictif ajout&eacute; aux domaines inconnus.</p>
          </div>
        </div>
        <div className="mt-6 border-t border-white/10 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-xs font-semibold text-violet-200">Mission simul&eacute;e {step} sur {scenario.stages.length-1}</p><p className="mt-1 text-xs text-slate-400">{scopeLabel} &middot; {previous.totalAnswers} &rarr; {current.totalAnswers} r&eacute;ponses</p></div>
            <div className="flex gap-2">
              <button type="button" disabled={step<=1} aria-label={"Mission pr\u00e9c\u00e9dente"} onClick={()=>setStepChoice(s=>Math.max(1,s-1))} className="min-h-11 rounded-lg border border-white/15 px-4 text-sm text-white enabled:hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35">&larr; Avant</button>
              <button type="button" disabled={step>=scenario.stages.length-1} aria-label="Mission suivante" onClick={()=>setStepChoice(s=>Math.min(scenario.stages.length-1,s+1))} className="min-h-11 rounded-lg border border-white/15 px-4 text-sm text-white enabled:hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35">Apr&egrave;s &rarr;</button>
            </div>
          </div>
          <input type="range" aria-label={"Choisir une mission simul\u00e9e"} min={1} max={scenario.stages.length-1} step={1} value={step} onChange={(e: ChangeEvent<HTMLInputElement>)=>setStepChoice(Number(e.target.value))} className="mt-5 w-full accent-violet-400"/>
          <div className="flex justify-between text-[11px] text-slate-500"><span>D&eacute;but du parcours</span><span>Fin du parcours</span></div>
        </div>
      </section>

      <ScoringInterpretationV493 scenario={scenario} stage={current} scope={scope}/>
      <section aria-labelledby="score-models-title" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-violet-300">Lecture comparative</p><h2 id="score-models-title" className="mt-1 text-xl font-bold">Avant &rarr; apr&egrave;s la mission</h2></div><span className="text-xs text-slate-500">Niveau /1000 &middot; fiabilit&eacute; s&eacute;par&eacute;e</span></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {MODELS.map(m=><ModelCard key={m.id} id={m.id} current={current} previous={previous} scope={scope}/>)}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <ProgressPlot scenario={scenario} scope={scope} selected={step}/>
        <section aria-labelledby="explanation-v492" className="rounded-[26px] border border-white/10 bg-[#141d34] p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[.14em] text-violet-300">Lecture p&eacute;dagogique</p>
          <h2 id="explanation-v492" className="mt-2 text-lg font-semibold text-white">Ce qui change vraiment</h2>
          <div className="mt-5 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-white/[.04] p-3"><p className="text-xs text-slate-400">R&eacute;ussite</p><p className="mt-1 font-semibold tabular-nums">{mission?.correct ?? 0}/{mission?.total ?? 0}</p></div>
            <div className="rounded-xl bg-white/[.04] p-3"><p className="text-xs text-slate-400">Nouvelles notions</p><p className="mt-1 font-semibold tabular-nums">{newKnowledge}</p></div>
          </div>
          <p className="mt-5 text-sm leading-6 text-slate-300">{mission?.explanation}</p>
          <div className="mt-5 rounded-xl border border-violet-300/15 bg-violet-300/[.06] p-3.5">
            <p className="text-xs font-semibold text-violet-200">Suggestion de r&eacute;vision &middot; simul&eacute;e</p>
            <p className="mt-2 text-sm leading-6 text-slate-200">{mission?.nextStep}</p>
          </div>
          <p className="mt-4 text-xs leading-6 text-slate-400">C4 prot&eacute;g&eacute;e : {c4After && !c4Before ? "Première estimation" : signed(guardedDelta)}. V4.9.1 : {stableAfter && !stableBefore ? "Première estimation" : signed(stableDelta)}. Les coefficients ne sont pas valid&eacute;s statistiquement.</p>
        </section>
      </div>

      <section aria-label={"D\u00e9tail de la mission"} className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-2xl border border-white/10 bg-[#111a2f] p-5">
          <h2 className="text-sm font-semibold">Trois interactions de la mission</h2>
          <ol className="mt-3 space-y-2 text-xs text-slate-300">{mission?.formats.map((text,index)=><li key={index} className="rounded-lg border border-white/10 bg-white/[.025] px-3 py-2">{index+1}. {text}</li>)}</ol>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">{mission?.summary}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#111a2f] p-5">
          <h2 className="text-sm font-semibold">Garanties de l&apos;exp&eacute;rience</h2>
          <p className="mt-3 text-xs leading-6 text-slate-300">{sameSource}</p>
          <p className="mt-2 text-xs leading-6 text-slate-300">Les snapshots sont calcul&eacute;s en m&eacute;moire. Aucune mutation Supabase, aucun &eacute;v&eacute;nement XP, aucun changement dans le jeu.</p>
          <p className="mt-2 text-xs leading-6 text-slate-400">{mission?.cappedBySession ?? 0} ajustement(s) plafonn&eacute;(s) ; {mission?.repeatsIgnored ?? 0} interaction(s) ignor&eacute;e(s) par l&apos;anti-double-comptage.</p>
        </div>
      </section>
      <footer className="border-t border-white/10 pt-5 text-xs leading-6 text-slate-500">Exp&eacute;rimentation V4.9.2 + interpr&eacute;tation V4.9.3 &mdash; aucune d&eacute;cision de remplacement du KR actuel. Toute activation exigerait une calibration, des snapshots historiques fiables, une revue de s&eacute;curit&eacute; et une strat&eacute;gie de retour arri&egrave;re.</footer>
    </div>
  </main>;
}
