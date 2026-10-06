import Link from "next/link";
import { Suspense } from "react";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getDuelPlayStateV1, getDuelResultV1, getDuelsOverviewV1 } from "@/lib/social/duels-v1";
import { DuelPlayer } from "@/components/duels/duel-player";
import { DuelInvitationControls } from "@/components/duels/duels-overview";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProductIcon } from "@/components/brand/product-icon";
function unavailable() { return <main className="mx-auto max-w-2xl space-y-4 px-4 pt-20"><Card className="space-y-4 p-6"><h1 className="text-xl font-semibold">Ce duel n’est plus disponible.</h1><Button asChild><Link href="/protected/duels">Retour aux duels</Link></Button></Card></main>; }
async function Content({ params }: { params: Promise<{ duelId: string }> }) {
  const { duelId } = await params;
  await requirePlayerEntryV1("/protected/duels");
  let state;
  try { state = await getDuelPlayStateV1(duelId); } catch { return unavailable(); }
  if (state.status === "cancelled" || state.status === "declined") return unavailable();
  if (state.status === "pending") {
    let overview; try { overview = await getDuelsOverviewV1(); } catch { return unavailable(); }
    const received = overview.received.some(item => item.duelId === duelId);
    return <main className="mx-auto max-w-2xl px-4 pt-20"><Card className="space-y-4 p-6"><h1 className="text-xl font-semibold">Duel contre {state.opponentUsername}</h1><p>{received ? "Tu as reçu une invitation" : "Invitation envoyée"} · 10 questions</p><DuelInvitationControls duelId={duelId} received={received} /><Link href="/protected/duels" className="inline-flex min-h-11 items-center text-brand-link">Retour aux duels</Link></Card></main>;
  }
  if (state.status !== "completed") return <DuelPlayer initialState={state} />;
  let result: Awaited<ReturnType<typeof getDuelResultV1>>; try { result = await getDuelResultV1(duelId); } catch { return unavailable(); }
  const outcome = result.winner === "draw" ? "Égalité" : result.winner === result.myRole ? "Victoire" : "Défaite";
  function answerText(question: typeof result.questions[number], answer: Record<string, unknown>) {
    if (answer.timeout === true) return "Temps écoulé";
    if (question.interactionType === "qcm") return question.publicPayload.options?.find(option => option.id === (answer.selected_option ?? answer.correct_option_id))?.label ?? "Réponse non disponible";
    if (question.interactionType === "true_false") return answer.value === true ? "Vrai" : "Faux";
    return Array.isArray(answer.accepted_answers) ? answer.accepted_answers.join(" / ") : String(answer.value ?? "");
  }
  return <main className="mx-auto max-w-3xl space-y-5 px-4 pb-6 pt-20"><Card className="space-y-5 p-6 text-center"><ProductIcon name="duels" className="size-20" /><h1 className="text-2xl font-bold">Duel terminé</h1><div className="grid grid-cols-2 gap-4"><p className="min-w-0 break-all">{result.challengerUsername}<strong className="block text-3xl">{result.challengerScore} / 10</strong></p><p className="min-w-0 break-all">{result.opponentUsername}<strong className="block text-3xl">{result.opponentScore} / 10</strong></p></div><p className="text-2xl font-bold text-brand-link">{outcome}</p><Button asChild><Link href="/protected/duels">Retour aux duels</Link></Button></Card>
    <details className="rounded-card border border-card-border bg-card p-5"><summary className="min-h-11 cursor-pointer font-semibold text-brand-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">Voir les réponses</summary><ol className="space-y-6 pt-4">{result.questions.map(question => <li key={question.position} className="space-y-3 border-t border-card-border pt-4"><h2 className="font-semibold">Question {question.position}</h2><p className="break-words">{question.prompt}</p><p className="break-words"><span className="text-muted-foreground">Ta réponse : </span>{answerText(question, question.ownAnswer)}</p><p className="break-words"><span className="text-muted-foreground">Bonne réponse : </span>{answerText(question, question.correctAnswer)}</p>{question.explanation && <p className="break-words"><span className="text-muted-foreground">Explication : </span>{question.explanation}</p>}</li>)}</ol></details>
  </main>;
}
export default function Page({ params }: { params: Promise<{ duelId: string }> }) { return <Suspense fallback={<main className="px-4 pt-20" aria-busy="true">Chargement du duel…</main>}><Content params={params} /></Suspense>; }
