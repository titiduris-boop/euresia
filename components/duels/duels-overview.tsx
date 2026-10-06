"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProductIcon } from "@/components/brand/product-icon";
import { respondDuelActionV1 } from "@/app/protected/duels/actions";
import type { DuelsOverviewV1 } from "@/lib/social/duels-v1";
export function DuelInvitationControls({ duelId, received }: { duelId: string; received: boolean }) {
  const router = useRouter(); const lock = useRef(false);
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  async function respond(action: "accept" | "decline" | "cancel") {
    if (lock.current) return; lock.current = true; setBusy(true);
    try { const result = await respondDuelActionV1(duelId, action); setMessage(result.message);
      if (result.ok && action === "accept") router.push(`/protected/duels/${duelId}`);
      router.refresh();
    } catch { setMessage("Impossible pour le moment. Réessaie."); }
    finally { lock.current = false; setBusy(false); }
  }
  return <div className="space-y-2"><div className="flex flex-wrap gap-2">{received ? <><Button disabled={busy} onClick={() => void respond("accept")}>Accepter</Button><Button variant="ghost" disabled={busy} onClick={() => void respond("decline")}>Refuser</Button></> : <Button variant="ghost" disabled={busy} onClick={() => void respond("cancel")}>Annuler</Button>}</div><p role="status" className="text-sm text-brand-link">{busy ? "Un instant…" : message}</p></div>;
}
export function DuelsOverview({ overview, created = false }: { overview: DuelsOverviewV1 | null; created?: boolean }) {
  const [tab, setTab] = useState<"toPlay" | "waiting" | "completed">("toPlay");
  const empty = overview && Object.values(overview).every(items => items.length === 0);
  return <main className="mx-auto w-full max-w-4xl space-y-5 px-4 pb-6 pt-16 sm:px-6">
    <header className="flex items-center gap-3"><ProductIcon name="duels" className="size-16" /><div><h1 className="foundation-h1">Duels</h1><p className="mt-1 text-muted-foreground">Défie tes amis sur 10 questions et découvre qui maîtrise le mieux sa culture.</p></div></header>
    {created && <p role="status" className="text-brand-link">Invitation envoyée !</p>}
    {!overview ? <Card className="space-y-3 p-5"><p role="alert">Tes duels sont indisponibles pour le moment.</p><Button onClick={() => window.location.reload()}>Réessayer</Button></Card> : empty ? <Card className="space-y-3 p-5"><h2 className="text-xl font-semibold">Pas encore de duel</h2><p>Ajoute un ami et lance ton premier défi.</p><Button asChild><Link href="/protected/friends">Voir mes amis</Link></Button></Card> : <>
      {overview.received.length > 0 && <section className="space-y-3"><h2 className="text-lg font-semibold">Invitations reçues</h2>{overview.received.map(item => <Card key={item.duelId} className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="break-all font-semibold text-brand-link">{item.opponentUsername}</p><p className="text-sm text-muted-foreground">10 questions · 10 secondes par question</p></div><DuelInvitationControls duelId={item.duelId} received /></Card>)}</section>}
      <div className="flex gap-2" aria-label="Catégories de duels">{([["toPlay", "À jouer"], ["waiting", "En attente"], ["completed", "Terminés"]] as const).map(([value, label]) => <Button key={value} className="min-w-0 flex-1 px-2" variant={tab === value ? "default" : "secondary"} aria-pressed={tab === value} onClick={() => setTab(value)}>{label}</Button>)}</div>
      <section aria-label={tab === "toPlay" ? "À jouer" : tab === "waiting" ? "En attente" : "Terminés"} className="space-y-3">
        {overview[tab].length === 0 && <p className="py-6 text-center text-muted-foreground">Aucun duel ici pour le moment.</p>}
        {overview[tab].map(item => <Card key={item.duelId} className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="break-all font-semibold text-brand-link">{item.opponentUsername}</p><p className="text-sm text-muted-foreground">{item.status === "pending" ? "Invitation envoyée" : item.status === "completed" ? `${item.myScore}–${item.theirScore} · ${item.myScore === item.theirScore ? "Égalité" : item.myScore! > item.theirScore! ? "Victoire" : "Défaite"}` : tab === "waiting" ? `Tu as terminé · En attente de ${item.opponentUsername}` : `${item.answeredCount}/10 questions`}</p></div>
          {item.status === "pending" ? <DuelInvitationControls duelId={item.duelId} received={false} /> : <Button asChild><Link prefetch={false} href={`/protected/duels/${item.duelId}`}>{item.status === "completed" ? "Voir le résultat" : item.answeredCount === 10 ? "Voir le duel" : item.answeredCount > 0 ? "Continuer" : "Commencer"}</Link></Button>}
        </Card>)}
      </section>
    </>}
  </main>;
}
