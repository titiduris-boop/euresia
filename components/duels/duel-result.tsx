"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProductIcon } from "@/components/brand/product-icon";
import type { getDuelResultV1 } from "@/lib/social/duels-v1";
type Result = Awaited<ReturnType<typeof getDuelResultV1>>;
function valueText(value: unknown) { return value === true ? "Vrai" : value === false ? "Faux" : typeof value === "string" ? value : ""; }
function AnswerChoice({ label, own, correct, timeout }: { label: string; own: boolean; correct: boolean; timeout: boolean }) {
  const state = correct ? "correct" : own ? "incorrect" : "neutral";
  return <div className={`flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-control border p-3 ${state === "correct" ? "border-emerald-500/60 bg-emerald-500/10" : state === "incorrect" ? "border-rose-500/60 bg-rose-500/10" : "border-card-border bg-card"}`}><span className="min-w-0 flex-1 break-words">{correct ? "✓ " : own && !timeout ? "✕ " : "○ "}{label}</span><span className="text-xs font-semibold">{own && correct ? "Ta réponse · Bonne réponse" : correct ? "Bonne réponse" : own && timeout ? "⏱ Temps écoulé" : own ? "Ta réponse" : ""}</span></div>;
}
export function DuelResult({ result, outcome }: { result: Result; outcome: string }) {
  const [open, setOpen] = useState(false); const corrections = useRef<HTMLElement>(null);
  function reveal() { setOpen(value => !value); if (!open) requestAnimationFrame(() => corrections.current?.scrollIntoView({ behavior: "smooth", block: "start" })); }
  const correctCount = result.questions.filter(q => q.interactionType === "qcm" ? q.ownAnswer.selected_option === q.correctAnswer.correct_option_id : q.interactionType === "true_false" ? q.ownAnswer.value === q.correctAnswer.value : !q.ownAnswer.timeout && (q.correctAnswer.accepted_answers as string[]).some(answer => answer.toLowerCase().trim() === String(q.ownAnswer.value ?? "").toLowerCase().trim())).length;
  const timeoutCount = result.questions.filter(q => q.ownAnswer.timeout === true).length;
  return <main className="mx-auto max-w-3xl space-y-5 px-4 pb-8 pt-16 sm:px-6">
    <Card className="space-y-5 p-5 text-center shadow-elevated sm:p-8"><ProductIcon name="duels" className="mx-auto size-16" /><p className="text-xs font-bold uppercase tracking-[.22em] text-brand-link">Duel terminé</p><h1 className="text-2xl font-bold">Résultat</h1>
      <div className="grid grid-cols-2 gap-3"><p className="min-w-0 break-words">{result.challengerUsername}<strong className="block text-3xl tabular-nums">{result.challengerScore}</strong></p><p className="min-w-0 break-words">{result.opponentUsername}<strong className="block text-3xl tabular-nums">{result.opponentScore}</strong></p></div>
      <div className="space-y-1"><p className="text-2xl font-extrabold text-brand-link">{outcome}</p><p>{correctCount} / 10 bonnes réponses</p></div>
      <div className="flex flex-wrap justify-center gap-2 text-sm"><span className="rounded-full border border-card-border px-3 py-1">{correctCount} correctes</span><span className="rounded-full border border-card-border px-3 py-1">{10 - correctCount - timeoutCount} erreur{10 - correctCount - timeoutCount > 1 ? "s" : ""}</span><span className="rounded-full border border-card-border px-3 py-1">{timeoutCount} temps écoulé</span></div>
      <div className="flex flex-col justify-center gap-2 sm:flex-row"><Button className="min-h-11" onClick={reveal} aria-expanded={open} aria-controls="duel-corrections">{open ? "Masquer la correction" : "Voir la correction"}</Button><Button className="min-h-11" variant="secondary" asChild><Link href="/protected/social">Retour à Social</Link></Button></div>
    </Card>
    {open && <section id="duel-corrections" ref={corrections} className="scroll-mt-5 space-y-4" aria-label="Correction complète"><h2 className="foundation-h2">Correction des 10 questions</h2><ol className="space-y-4">{result.questions.map(question => {
      const { interactionType, ownAnswer, correctAnswer } = question;
      const correct = interactionType === "qcm" ? ownAnswer.selected_option === correctAnswer.correct_option_id : interactionType === "true_false" ? ownAnswer.value === correctAnswer.value : !ownAnswer.timeout && (correctAnswer.accepted_answers as string[]).some(answer => answer.toLowerCase().trim() === String(ownAnswer.value ?? "").toLowerCase().trim());
      const acceptedAnswers = interactionType === "short_answer" ? correctAnswer.accepted_answers as string[] : [];
      const options = question.publicPayload.options ?? [];
      return <li key={question.position}><Card className="space-y-4 p-4 sm:p-5"><header className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">Question {question.position}</h3><span className={`rounded-full px-3 py-1 text-xs font-bold ${ownAnswer.timeout ? "bg-amber-500/10 text-amber-600" : correct ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"}`}>{ownAnswer.timeout ? "⏱ TEMPS ÉCOULÉ" : correct ? "✓ CORRECT" : "✕ INCORRECT"}</span></header><p className="break-words text-base font-medium leading-relaxed">{question.prompt}</p>
        {interactionType === "qcm" && <div className="space-y-2">{ownAnswer.timeout && <AnswerChoice label="Temps écoulé" own timeout correct={false} />}{options.map(option => <AnswerChoice key={option.id} label={option.label} own={!ownAnswer.timeout && ownAnswer.selected_option === option.id} correct={correctAnswer.correct_option_id === option.id} timeout={Boolean(ownAnswer.timeout)} />)}</div>}
        {interactionType === "true_false" && <div className="grid grid-cols-2 gap-2">{ownAnswer.timeout && <div className="col-span-2"><AnswerChoice label="Temps écoulé" own timeout correct={false} /></div>}{[true, false].map(value => <AnswerChoice key={String(value)} label={value ? "VRAI" : "FAUX"} own={!ownAnswer.timeout && ownAnswer.value === value} correct={correctAnswer.value === value} timeout={Boolean(ownAnswer.timeout)} />)}</div>}
        {interactionType === "short_answer" && <div className="grid gap-3 sm:grid-cols-2"><div><p className="mb-1 text-xs font-semibold text-muted-foreground">Ta réponse</p><div className={`min-h-12 break-words rounded-control border p-3 ${ownAnswer.timeout ? "border-amber-500/50" : correct ? "border-emerald-500/50" : "border-rose-500/50"}`}>{ownAnswer.timeout ? "⏱ Temps écoulé" : valueText(ownAnswer.value)}<span className="ml-2 font-semibold">{ownAnswer.timeout ? "" : correct ? "✓ Correct" : "✕ Incorrect"}</span></div></div><div><p className="mb-1 text-xs font-semibold text-muted-foreground">{acceptedAnswers.length > 1 ? "Réponses acceptées" : "Bonne réponse"}</p><div className="space-y-1">{acceptedAnswers.map(answer => <div key={answer} className="min-h-12 break-words rounded-control border border-emerald-500/50 bg-emerald-500/10 p-3">✓ {answer}</div>)}</div></div></div>}
        {question.explanation && <aside className="rounded-control border border-card-border bg-accent/40 p-4"><h4 className="mb-1 font-semibold">💡 Pourquoi ?</h4><p className="break-words leading-relaxed">{question.explanation}</p></aside>}
      </Card></li>;
    })}</ol></section>}
  </main>;
}
