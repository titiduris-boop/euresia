import { ArrowRight, BookOpen, Check, ChevronRight, Compass, Sparkles } from "lucide-react";
import { DomainIconV1 } from "@/components/design/domain-icon-v1";
import { Button } from "@/components/ui/button";
import type { V4Feedback } from "@/lib/learning/progression-feedback-v4";

type MissionCompletionPreviewProps = {
  mission: {
    name: string;
    domain: string;
    level: number;
    correct: number;
    total: number;
    xp: number;
    review: string;
  };
  masteryScore: number;
  reliability: number;
  lowReliability: boolean;
  feedback: V4Feedback;
};

const domainSlugs: Record<string, string> = {
  Sciences: "science",
  Histoire: "history",
  Géographie: "geography",
};

export function MissionCompletionPreviewV4({
  mission,
  masteryScore,
  reliability,
  lowReliability,
  feedback,
}: MissionCompletionPreviewProps) {
  const titleId = `mission-${domainSlugs[mission.domain]}`;
  const actionNoteId = `${titleId}-actions`;
  const reliabilityPercent = Math.round(reliability * 100);

  return (
    <article aria-labelledby={titleId} className="relative min-w-0 overflow-hidden rounded-[28px] border border-white/10 bg-[#111726] shadow-[0_20px_65px_-35px_rgba(0,0,0,0.7)]">
      <div className="relative border-b border-white/[0.07] bg-[linear-gradient(115deg,rgba(124,58,237,0.16),rgba(37,99,235,0.06)_65%,transparent)] px-5 pb-6 pt-6 sm:px-8 sm:pb-8 sm:pt-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-violet-300/40 to-transparent" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <DomainIconV1 slug={domainSlugs[mission.domain]} />
            <p className="text-xs font-medium text-slate-300">{mission.domain}<span aria-hidden="true" className="mx-2 text-slate-600">/</span><span className="text-slate-400">Niveau {mission.level}</span></p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/15 bg-emerald-300/[0.06] px-2.5 py-1 text-[11px] font-medium text-emerald-200"><Check aria-hidden="true" className="size-3" />Mission terminée</span>
        </div>

        <div className="mt-6 grid items-end gap-6 sm:mt-7 md:grid-cols-[1fr_auto] md:gap-8">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-violet-300">Une étape de plus</p>
            <h2 id={titleId} className="max-w-xl text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl">{mission.name}</h2>
            <div className="mt-5 flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-200"><Check aria-hidden="true" className="size-4" /></span>
              <div><p className="text-lg font-semibold tabular-nums text-white">{mission.correct}<span className="mx-1 text-sm font-normal text-slate-500">/ {mission.total}</span></p><p className="text-xs text-slate-400">Bonnes réponses</p></div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-violet-300/15 bg-gradient-to-br from-violet-400/[0.1] to-blue-400/[0.03] px-5 py-4 md:min-w-48 md:flex-col md:items-start md:gap-2 md:px-6 md:py-5">
            <p className="flex items-center gap-2 text-xs font-medium text-violet-200"><Sparkles aria-hidden="true" className="size-3.5" />XP gagnés <span className="font-normal text-violet-300/70">· exemple</span></p>
            <p className="shrink-0 text-4xl font-semibold tracking-tight tabular-nums text-white sm:text-5xl">+{mission.xp}<span className="ml-1.5 text-sm font-medium tracking-normal text-violet-200">XP</span></p>
          </div>
        </div>
      </div>

      <div className="space-y-6 p-5 sm:p-8">
        <div className="grid gap-6 md:grid-cols-[0.9fr_1.1fr] md:gap-8">
          <section aria-labelledby={`${titleId}-mastery`} className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#0d1321] p-5">
            <h3 id={`${titleId}-mastery`} className="text-xs font-medium text-slate-300">Maîtrise de {mission.domain}</h3>
            {lowReliability ? (
              <div className="mt-4 flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-400/[0.08] text-violet-300"><Compass aria-hidden="true" className="size-5" /></span>
                <p className="text-lg font-medium tracking-tight text-slate-200">Estimation en cours</p>
              </div>
            ) : (
              <>
                <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <p className="text-4xl font-semibold tracking-tight tabular-nums text-white">{masteryScore}<span className="ml-2 text-xs font-normal tracking-normal text-slate-500">/ 1000</span></p>
                  {feedback.delta !== null && feedback.delta > 0 && <span className="rounded-md bg-violet-400/10 px-2 py-1 text-[11px] font-medium tabular-nums text-violet-200">+{feedback.delta} estimés</span>}
                </div>
                <div role="meter" aria-label={`Maîtrise estimée en ${mission.domain}`} aria-valuemin={0} aria-valuemax={1000} aria-valuenow={masteryScore} className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-400" style={{ width: `${masteryScore / 10}%` }} />
                </div>
              </>
            )}
            <p className="mt-3 text-[11px] leading-5 text-slate-400">{lowReliability ? "Le score reste masqué pendant cette estimation très incertaine." : feedback.delta === null ? "Première estimation" : feedback.delta > 0 ? "Évolution estimée : +" + feedback.delta : feedback.delta < 0 ? "Évolution estimée : " + feedback.delta : "Maîtrise estimée stable"}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
              <span className="text-[11px] text-slate-400">Fiabilité de l’estimation</span>
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="flex gap-1">{[20, 40, 60, 80, 100].map(step => <span key={step} className={`h-2 w-3 rounded-sm ${reliabilityPercent >= step ? "bg-violet-300/70" : "bg-white/[0.08]"}`} />)}</span>
                <span className="text-xs font-medium tabular-nums text-slate-300">{reliabilityPercent} %</span>
              </div>
            </div>
            <p className="mt-2 text-[10px] leading-4 text-slate-500">La fiabilité reste distincte de la maîtrise.</p>
          </section>

          <section aria-labelledby={`${titleId}-feedback`} className="min-w-0 py-1 md:py-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Votre progression</p>
            <h3 id={`${titleId}-feedback`} className="mt-3 text-lg font-semibold leading-snug tracking-tight text-slate-100">{feedback.headline}</h3>
            <p className="mt-3 max-w-lg text-sm leading-7 text-slate-300">{feedback.summary}</p>
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-violet-300/10 bg-violet-300/[0.04] p-3.5">
              <BookOpen aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-violet-300" />
              <p className="text-xs leading-6 text-violet-200">{feedback.nextStep}</p>
            </div>
          </section>
        </div>

        <div className="border-t border-white/[0.07] pt-5">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button type="button" aria-disabled="true" aria-describedby={actionNoteId} title="Action simulée : aucun apprentissage ne sera lancé" className="min-h-12 whitespace-normal rounded-xl border border-violet-300/20 bg-gradient-to-r from-violet-600 to-indigo-600 px-5 text-white shadow-[0_4px_20px_-8px_rgba(124,58,237,0.6)] transition-[filter,box-shadow] hover:brightness-110 focus-visible:ring-violet-300 focus-visible:ring-offset-[#111726]">
              Continuer l’apprentissage<ArrowRight aria-hidden="true" />
            </Button>
            <Button type="button" variant="ghost" aria-disabled="true" aria-describedby={actionNoteId} title="Action simulée : aucune révision ne sera lancée" className="min-h-12 whitespace-normal rounded-xl border border-white/10 px-5 font-medium text-slate-300 hover:bg-white/[0.05] hover:text-white focus-visible:ring-violet-300 focus-visible:ring-offset-[#111726]">
              Approfondir cette notion<ChevronRight aria-hidden="true" />
            </Button>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-slate-400">Notion proposée : <span className="text-slate-300">{mission.review}</span></p>
          <p id={actionNoteId} className="mt-1 text-[10px] leading-5 text-slate-500">Aperçu des actions uniquement. Aucun lancement de révision ni attribution d’XP.</p>
        </div>
      </div>
    </article>
  );
}
