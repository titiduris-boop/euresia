import Link from "next/link";
import { Suspense } from "react";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getDuelPlayStateV1, getDuelResultV1, getDuelsOverviewV1 } from "@/lib/social/duels-v1";
import { DuelPlayer } from "@/components/duels/duel-player";
import { DuelResult } from "@/components/duels/duel-result";
import { DuelInvitationControls } from "@/components/duels/duels-overview";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
function unavailable() { return <main className="mx-auto max-w-2xl space-y-4 px-4 pt-20"><Card className="space-y-4 p-6"><h1 className="text-xl font-semibold">Ce duel n’est plus disponible.</h1><Button asChild><Link href="/protected/social">Retour à Social</Link></Button></Card></main>; }
async function Content({ params }: { params: Promise<{ duelId: string }> }) {
  const { duelId } = await params;
  await requirePlayerEntryV1("/protected/duels");
  let state;
  try { state = await getDuelPlayStateV1(duelId); } catch { return unavailable(); }
  if (state.status === "cancelled" || state.status === "declined") return unavailable();
  if (state.status === "pending") {
    let overview; try { overview = await getDuelsOverviewV1(); } catch { return unavailable(); }
    const received = overview.received.some(item => item.duelId === duelId);
    return <main className="mx-auto max-w-2xl px-4 pt-20"><Card className="space-y-4 p-6"><h1 className="text-xl font-semibold">Duel contre {state.opponentUsername}</h1><p>{received ? "Tu as reçu une invitation" : "Invitation envoyée"} · 10 questions</p><DuelInvitationControls duelId={duelId} received={received} /><Link href="/protected/social" className="inline-flex min-h-11 items-center text-brand-link">Retour à Social</Link></Card></main>;
  }
  if (state.status !== "completed") return <DuelPlayer initialState={state} />;
  let result: Awaited<ReturnType<typeof getDuelResultV1>>; try { result = await getDuelResultV1(duelId); } catch { return unavailable(); }
  const outcome = result.winner === "draw" ? "Égalité" : result.winner === result.myRole ? "Victoire" : "Défaite";
  return <DuelResult result={result} outcome={outcome} />;
}
export default function Page({ params }: { params: Promise<{ duelId: string }> }) { return <Suspense fallback={<main className="px-4 pt-20" aria-busy="true">Chargement du duel…</main>}><Content params={params} /></Suspense>; }
