import { ArrowRight, BookOpen, Check, ChevronRight, Compass, Sparkles } from "lucide-react";
import { DomainIconV1 } from "@/components/design/domain-icon-v1";
import { domainSlugFromNameV1 } from "@/components/design/domain-name-icon-v1";
import { Button } from "@/components/ui/button";
import type { V4Feedback } from "@/lib/learning/progression-feedback-v4";

type MissionCompletionPreviewProps = {
  mission: {
    name: string;
    domain: string;
    level: number | null;
    correct: number;
    total: number;
    xp: number | null;
    review: string;
  };
  masteryScore: number | null;
  reliability: number;
  lowReliability: boolean;
  feedback: V4Feedback;
  currentState?: boolean;
  previewId?: string;
  domainSlug?: string;
};

export function MissionCompletionPreviewV4({
  mission,
  masteryScore,
  reliability,
  lowReliability,
  feedback,
  currentState = false,
  previewId,
  domainSlug,
}: MissionCompletionPreviewProps) {
  const slug = domainSlug ?? domainSlugFromNameV1(mission.domain);
  const titleId = `mission-${previewId ?? slug}`;
  const actionNoteId = `${titleId}-actions`;
  const reliabilityPercent = Math.round(reliability * 100);

  return (
    <article aria-labelledby={titleId} className="relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111726] shadow-[0_12px_40px_-24px_rgba(0,0,0,0.7)] [overflow-wrap:anywhere]">
      <div className="relative border-b border-white/[0.07] bg-[linear-gradient(115deg,rgba(124,58,237,0.16),rgba(37,99,235,0.06)_65%,transparent)] p-4">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-violet-300/40 to-transparent" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 [&>span]:size-8">
            <DomainIconV1 slug={slug} />
            <p className="text-xs font-medium text-slate-300">{mission.domain}<span className="mt-0.5 block text-[10px] font-normal text-slate-400">{mission.level === null ? "Mission réelle · lecture seule" : `Niveau ${mission.level}`}</span></p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-300/15 bg-emerald-300/[0.06] px-2 py-1 text-[10px] font-medium text-emerald-200"><Check aria-hidden="true" className="size-3" />Terminée</span>
        </div>
        <h2 id={titleId} className="mt-3 min-h-[2.75rem] text-lg font-semibold leading-snug tracking-tight text-white">{mission.name}</h2>
        <div className="mt-3 grid grid-cols-2 items-center gap-3 border-t border-white/[0.07] pt-3">
          <div><p className="text-2xl font-semibold tabular-nums text-white">{mission.correct}<span className="ml-1 text-sm font-normal text-slate-500">/ {mission.total}</span></p><p className="mt-0.5 text-[11px] text-slate-400">Bonnes réponses</p></div>
          <div className="min-w-0 border-l border-violet-300/15 pl-3">
            {mission.xp === null ? <p className="text-xs font-medium text-slate-300">XP non disponibles</p> : <p className="text-3xl font-semibold tracking-tight tabular-nums text-white">+{mission.xp}<span className="ml-1 text-xs font-medium tracking-normal text-violet-200">XP</span></p>}
            <p className="mt-0.5 flex items-center gap-1 text-[10px] text-violet-200"><Sparkles aria-hidden="true" className="size-3 shrink-0" />{currentState ? "Source : événements XP" : "XP gagnés · exemple"}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <section aria-labelledby={`${titleId}-mastery`} className="min-w-0 rounded-xl border border-white/[0.07] bg-[#0d1321] p-3">
          <h3 id={`${titleId}-mastery`} className="text-[11px] font-medium text-slate-300">{currentState ? "Maîtrise actuelle estimée" : `Maîtrise de ${mission.domain}`}</h3>
          {lowReliability || masteryScore === null ? (
            <div className="mt-2 flex min-h-11 items-center gap-2">
              <Compass aria-hidden="true" className="size-5 shrink-0 text-violet-300" />
              <p className="text-sm font-medium text-slate-200">Estimation en cours</p>
            </div>
          ) : (
            <>
              <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-white">{masteryScore}<span className="ml-1.5 text-[11px] font-normal tracking-normal text-slate-500">/ 1000</span></p>
              <div role="meter" aria-label={`Maîtrise estimée en ${mission.domain}`} aria-valuemin={0} aria-valuemax={1000} aria-valuenow={masteryScore} className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-400" style={{ width: `${masteryScore / 10}%` }} />
              </div>
            </>
          )}
          <p className="mt-2 text-[10px] leading-4 text-slate-400">{currentState ? "Évolution non reconstituable" : lowReliability ? "Score masqué : estimation encore incertaine." : feedback.delta === null ? "Première estimation" : feedback.delta > 0 ? "Évolution estimée : +" + feedback.delta : feedback.delta < 0 ? "Évolution estimée : " + feedback.delta : "Maîtrise estimée stable"}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-2">
            <span className="text-[10px] text-slate-400">Fiabilité</span>
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="flex gap-1">{[20, 40, 60, 80, 100].map(step => <span key={step} className={`h-1.5 w-2.5 rounded-sm ${reliabilityPercent >= step ? "bg-violet-300/70" : "bg-white/[0.08]"}`} />)}</span>
              <span className="text-[11px] font-medium tabular-nums text-slate-300">{currentState && masteryScore === null ? "Indisponible" : `${reliabilityPercent} %`}</span>
            </div>
          </div>
          <p className="mt-1 text-[10px] leading-4 text-slate-500">{currentState ? "V4 · notions de cette mission, état courant uniquement." : "Distincte de la maîtrise."}</p>
        </section>

        <section aria-labelledby={`${titleId}-feedback`} className="min-w-0 flex-1">
          <h3 id={`${titleId}-feedback`} className="text-sm font-semibold leading-5 tracking-tight text-slate-100">{feedback.headline}</h3>
          <p className="mt-2 text-xs leading-5 text-slate-300">{feedback.summary}</p>
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-violet-300/10 bg-violet-300/[0.04] p-2.5">
            <BookOpen aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-violet-300" />
            <p className="text-[11px] leading-5 text-violet-200">{feedback.nextStep}</p>
          </div>
        </section>

        <div className="border-t border-white/[0.07] pt-3">
          <div className="flex flex-col gap-1.5">
            <Button type="button" aria-disabled="true" aria-describedby={actionNoteId} title="Action simulée : aucun apprentissage ne sera lancé" className="w-full whitespace-normal rounded-lg border border-violet-300/20 bg-gradient-to-r from-violet-600 to-indigo-600 px-3 text-xs text-white shadow-[0_4px_20px_-8px_rgba(124,58,237,0.6)] transition-[filter,box-shadow] hover:brightness-110 focus-visible:ring-violet-300 focus-visible:ring-offset-[#111726]">
              Continuer l’apprentissage<ArrowRight aria-hidden="true" />
            </Button>
            <Button type="button" variant="ghost" aria-disabled="true" aria-describedby={actionNoteId} title="Action simulée : aucune révision ne sera lancée" className="min-h-10 w-full whitespace-normal rounded-lg border border-white/10 px-3 text-xs font-medium text-slate-300 hover:bg-white/[0.05] hover:text-white focus-visible:ring-violet-300 focus-visible:ring-offset-[#111726]">
              Approfondir<ChevronRight aria-hidden="true" />
            </Button>
          </div>
          <p id={actionNoteId} className="mt-2 text-[10px] leading-4 text-slate-500">Actions simulées : aucune révision lancée, aucun XP attribué.</p>
        </div>
      </div>
    </article>
  );
}
