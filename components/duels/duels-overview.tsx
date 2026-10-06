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
  const router = useRouter(); const lock = useRef(false); const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  async function respond(action: "accept" | "decline" | "cancel") {
    if (lock.current) return; lock.current = true; setBusy(true);
    try { const result = await respondDuelActionV1(duelId, action); setMessage(result.message); if (result.ok && action === "accept") router.push(`/protected/duels/${duelId}`); router.refresh(); }
    catch { setMessage("Impossible pour le moment. Réessaie."); } finally { lock.current = false; setBusy(false); }
  }
  return <div className="space-y-1"><div className="flex flex-wrap gap-2">{received ? <><Button className="min-h-11" disabled={busy} onClick={() => void respond("accept")}>Accepter</Button><Button className="min-h-11" variant="ghost" disabled={busy} onClick={() => void respond("decline")}>Refuser</Button></> : <Button className="min-h-11" variant="ghost" disabled={busy} onClick={() => void respond("cancel")}>Annuler</Button>}</div><p role="status" className="text-sm text-brand-link">{busy ? "Un instant…" : message}</p></div>;
}

function DuelRow({ item, kind }: { item: DuelsOverviewV1["toPlay"][number]; kind: "received" | "toPlay" | "waiting" | "completed" }) {
  const outcome = item.myScore === item.theirScore ? "Égalité" : (item.myScore ?? 0) > (item.theirScore ?? 0) ? "Victoire" : "Défaite";
  return <li><Card className="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4"><div className="min-w-0 flex-1"><p className="break-words font-semibold text-brand-link">{item.opponentUsername}</p>
    {kind === "received" ? <p className="text-sm text-muted-foreground">10 questions</p> : kind === "toPlay" ? <><p className="text-sm text-muted-foreground">Question {item.answeredCount + 1} / 10</p><progress className="duel-progress mt-2 h-2 w-full max-w-sm" max={10} value={item.answeredCount} aria-label={`${item.answeredCount} questions sur 10 terminées`} /></> : kind === "waiting" ? <p className="text-sm text-muted-foreground">{item.status === "pending" ? "Invitation envoyée" : `Tu as terminé · En attente de ${item.opponentUsername}`}</p> : <p className="text-sm text-muted-foreground"><strong className="mr-2 text-foreground">{item.myScore} – {item.theirScore}</strong>{outcome}</p>}
    </div>
    {kind === "received" ? <DuelInvitationControls duelId={item.duelId} received /> : kind === "waiting" && item.status === "pending" ? <DuelInvitationControls duelId={item.duelId} received={false} /> : kind === "waiting" ? null : <Button className="min-h-11" asChild><Link prefetch={false} href={`/protected/duels/${item.duelId}`}>{kind === "completed" ? "Voir le résultat" : item.answeredCount > 0 ? "Continuer" : "Commencer"}</Link></Button>}
  </Card></li>;
}
function DuelSection({ title, kind, items }: { title: string; kind: "received" | "toPlay" | "waiting" | "completed"; items: DuelsOverviewV1["toPlay"] }) {
  return <section className="space-y-3" aria-labelledby={`social-${kind}`}><h2 id={`social-${kind}`} className="flex items-center gap-2 text-lg font-bold"><ProductIcon name="duels" className="size-8" />{title}<span className="text-sm font-normal text-muted-foreground">{items.length}</span></h2>{items.length ? <ul className="space-y-2">{items.map(item => <DuelRow key={item.duelId} item={item} kind={kind} />)}</ul> : <p className="rounded-control border border-dashed border-card-border px-4 py-3 text-sm text-muted-foreground">{kind === "received" ? "Aucun défi reçu." : "Aucun duel ici pour le moment."}</p>}</section>;
}
export function DuelsOverview({ overview }: { overview: DuelsOverviewV1 | null; created?: boolean }) {
  return <section className="space-y-5" aria-labelledby="social-duels-title"><h2 id="social-duels-title" className="foundation-h2">Mes duels</h2>{!overview ? <Card className="space-y-3 p-4"><p role="alert">Tes duels sont indisponibles pour le moment.</p><Button className="min-h-11" onClick={() => window.location.reload()}>Réessayer</Button></Card> : <><DuelSection title="À jouer" kind="toPlay" items={overview.toPlay} /><DuelSection title="En attente" kind="waiting" items={overview.waiting} /><DuelSection title="Terminés" kind="completed" items={overview.completed} /></>}</section>;
}
export function ReceivedDuelsSection({ overview }: { overview: DuelsOverviewV1 | null }) {
  return <section className="space-y-3" aria-labelledby="social-received-duels">{!overview ? <><h2 id="social-received-duels" className="text-lg font-bold">Défis reçus</h2><p role="alert" className="text-sm text-muted-foreground">Les défis reçus sont indisponibles pour le moment.</p></> : <DuelSection title="Défis reçus" kind="received" items={overview.received} />}</section>;
}
