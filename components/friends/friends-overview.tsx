"use client";

import { useRef, useState } from "react";
import { createDuelActionV1 } from "@/app/protected/duels/actions";
import { useRouter } from "next/navigation";
import { ProductIcon } from "@/components/brand/product-icon";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { FriendCandidateV1, FriendsOverviewV1 } from "@/lib/social/friends-v1";
import { FRIEND_RELATION_LABELS_V1, type FriendsFeedbackV1 } from "@/lib/social/friends-ui-v1";
import { searchFriendsV1, refreshFriendsV1, sendFriendV1, acceptFriendV1, declineFriendV1, cancelFriendV1, removeFriendUiV1 } from "@/app/protected/friends/actions";
import { DuelsOverview, ReceivedDuelsSection } from "@/components/duels/duels-overview";
import type { DuelsOverviewV1 } from "@/lib/social/duels-v1";

export function ChallengeDuelV1({ username }: { username: string }) {
  const router = useRouter(); const lock = useRef(false);
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  async function challenge() {
    if (lock.current) return; lock.current = true; setBusy(true);
    try { const result = await createDuelActionV1(username); setMessage(result.message); if (result.ok) router.refresh(); }
    catch { setMessage("Impossible pour le moment. Réessaie."); }
    finally { lock.current = false; setBusy(false); }
  }
  return <div className="space-y-1"><Button disabled={busy} size="sm" aria-label={`Défier ${username}`} onClick={() => void challenge()}><ProductIcon name="duels" className="size-6" />{busy ? "Un instant…" : "Défier"}</Button><p role="status" className="max-w-64 text-xs text-brand-link">{message}</p></div>;
}
type FriendRowV1Props = {
  username: string;
  children: React.ReactNode;
  id?: string;
  role?: React.AriaRole;
  "aria-selected"?: boolean;
  className?: string;
  onMouseEnter?: React.MouseEventHandler<HTMLLIElement>;
};
export function FriendRowV1({ username, children, id, role, "aria-selected": ariaSelected, className, onMouseEnter }: FriendRowV1Props) {
  return <li id={id} role={role} aria-selected={ariaSelected} onMouseEnter={onMouseEnter} className={`min-w-0 rounded-control border border-card-border bg-card p-3 ${className ?? ""}`}><div className="flex flex-wrap items-center justify-between gap-3"><span className="min-w-0 break-all font-semibold text-brand-link">{username}</span><div className="flex flex-wrap items-center gap-2">{children}</div></div></li>;
}

export function FriendsOverview({ initialOverview, duelsOverview = null }: { initialOverview: FriendsOverviewV1 | null; duelsOverview?: DuelsOverviewV1 | null }) {
  const [overview, setOverview] = useState(initialOverview);
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState<FriendCandidateV1[]>([]);
  const [searched, setSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const locked = useRef(false);
  const generation = useRef(0);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const validQuery = query.trim().length >= 3;

  async function search(value = query) {
    const normalized = value.trim();
    if (normalized.length < 3 || normalized.length > 20) return;
    const version = ++generation.current;
    setSearchError(null); setSearched(false); setActiveIndex(-1);
    setBusy(true);
    try {
      const result = await searchFriendsV1(normalized);
      if (version !== generation.current) return;
      const ranked = [...result.candidates].sort((a, b) => {
        const ap = a.username.toLocaleLowerCase().startsWith(normalized.toLocaleLowerCase()) ? 0 : 1;
        const bp = b.username.toLocaleLowerCase().startsWith(normalized.toLocaleLowerCase()) ? 0 : 1;
        return ap - bp;
      });
      setCandidates(ranked); setSearchError(result.error); setSearched(true);
      if (result.overview) setOverview(result.overview);
    } catch { if (version === generation.current) setSearchError("La recherche est indisponible. Réessaie dans un instant."); }
    finally { if (version === generation.current) setBusy(false); }
  }
  async function mutate(action: (value: string) => Promise<FriendsFeedbackV1>, value: string) {
    if (locked.current) return;
    locked.current = true; setBusy(true); setMessage("");
    const version = ++generation.current;
    try {
      const result = await action(value);
      setMessage(result.message); setOverview(result.overview);
      if (validQuery && searched) {
        // The mutation has completed: a search transport failure must not undo its feedback.
        // Invalidate old relation controls until the server supplies a fresh projection.
        if (version === generation.current) setCandidates([]);
        try {
          const updated = await searchFriendsV1(query);
          if (version === generation.current) {
            setCandidates(updated.candidates); setSearchError(updated.error);
            if (updated.overview) setOverview(updated.overview);
          }
        } catch {
          if (version === generation.current) setSearchError("La recherche est indisponible. Réessaie dans un instant.");
        }
      }
    } catch { setMessage("Impossible pour le moment. Réessaie dans un instant."); }
    finally { locked.current = false; setBusy(false); }
  }
  async function retry() {
    if (locked.current) return;
    locked.current = true; setBusy(true);
    try { setOverview(await refreshFriendsV1()); }
    catch { setMessage("Impossible pour le moment. Réessaie dans un instant."); }
    finally { locked.current = false; setBusy(false); }
  }
  function action(label: string, username: string, operation: (value: string) => Promise<FriendsFeedbackV1>, value = username, secondary = false) {
    return <Button size="sm" variant={secondary ? "ghost" : "default"} disabled={busy} aria-label={`${label} : ${username}`} onClick={() => void mutate(operation, value)}>{label}</Button>;
  }
  return <main className="friends-page mx-auto w-full max-w-5xl space-y-6 px-4 pb-8 pt-16 text-sm sm:px-6">
    <header className="flex items-center gap-3"><ProductIcon name="friends" className="size-12" sizes="48px" /><div><h1 className="foundation-h1">Social</h1><p className="mt-1 text-muted-foreground">Retrouve tes amis, lance des défis et suis tes duels.</p></div></header>
    <p role="status" aria-live="polite" aria-atomic="true" className="text-brand-link">{busy ? "Un instant…" : message}</p>
    <Card className="space-y-3 p-4 sm:p-5"><h2 className="text-lg font-semibold">Trouver un joueur</h2>
      <form className="flex flex-wrap items-end gap-2" onSubmit={event => { event.preventDefault(); if (debounceTimer.current) clearTimeout(debounceTimer.current); void search(); }}>
        <div className="min-w-0 flex-1 basis-48"><label htmlFor="friend-username" className="mb-2 block font-medium">Username public</label>
          <Input id="friend-username" name="friend-search" type="search" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={20} role="combobox" aria-autocomplete="list" aria-expanded={validQuery && (busy || searched || !!searchError)} aria-controls="friend-search-results" aria-activedescendant={activeIndex >= 0 ? `friend-candidate-${activeIndex}` : undefined} aria-describedby="friend-search-help" onKeyDown={event => {
            if (event.key === "Escape") { generation.current++; if (debounceTimer.current) clearTimeout(debounceTimer.current); setSearched(false); setSearchError(null); setCandidates([]); setBusy(false); setActiveIndex(-1); return; }
            if (event.key === "ArrowDown" && candidates.length) { event.preventDefault(); setActiveIndex(index => Math.min(index + 1, candidates.length - 1)); }
            if (event.key === "ArrowUp" && candidates.length) { event.preventDefault(); setActiveIndex(index => Math.max(index - 1, 0)); }
            if (event.key === "Enter" && activeIndex >= 0 && candidates[activeIndex]) { event.preventDefault(); const selected = candidates[activeIndex]; if (selected.relationState === "none") void mutate(sendFriendV1, selected.username); else setActiveIndex(-1); }
          }} value={query} onChange={event => { const value = event.target.value; generation.current++; setQuery(value); setActiveIndex(-1); setSearchError(null); setSearched(false); if (debounceTimer.current) clearTimeout(debounceTimer.current); if (value.trim().length < 3 || value.trim().length > 20) { setCandidates([]); setBusy(false); return; } debounceTimer.current = setTimeout(() => void search(value), 250); }} /></div>
        <Button type="submit" disabled={!validQuery || busy}>Rechercher</Button>
      </form>
      <p id="friend-search-help" className="text-xs text-muted-foreground">{!query.trim() ? "Retrouve un joueur grâce à son username public." : !validQuery ? "Saisis au moins 3 caractères." : "Jusqu’à 10 joueurs par recherche."}</p>
      <div aria-live="polite" aria-busy={busy}>
        {busy && <p className="py-2 text-xs text-muted-foreground" role="status">Recherche…</p>}
        {searchError ? <p role="alert">Recherche indisponible pour le moment.</p> : searched && candidates.length === 0 ? <p className="text-muted-foreground">Aucun joueur trouvé</p> : null}
        <ul id="friend-search-results" role="listbox" className="space-y-2">{candidates.map((candidate, index) => {
          const incoming = overview?.received.find(request => request.username === candidate.username);
          return <FriendRowV1 id={`friend-candidate-${index}`} role="option" aria-selected={activeIndex === index} key={candidate.username} onMouseEnter={() => setActiveIndex(index)} className={`cursor-pointer ${activeIndex === index ? "ring-2 ring-brand-link" : ""}`} username={candidate.username}>
            <span className="text-xs text-muted-foreground">{FRIEND_RELATION_LABELS_V1[candidate.relationState]}</span>
            {candidate.relationState === "none" && action("Ajouter", candidate.username, sendFriendV1)}
            {candidate.relationState === "outgoing_pending" && <Button disabled size="sm" variant="secondary">Demande envoyée</Button>}
            {candidate.relationState === "incoming_pending" && incoming && <>{action("Accepter", candidate.username, acceptFriendV1, incoming.requestId)}{action("Refuser", candidate.username, declineFriendV1, incoming.requestId, true)}</>}
            {candidate.relationState === "incoming_pending" && !incoming && <span className="text-xs">Retrouve cette demande ci-dessous ou relance la recherche.</span>}
            {candidate.relationState === "friend" && <ChallengeDuelV1 username={candidate.username} />}
          </FriendRowV1>;
        })}</ul>
      </div>
    </Card>
    {!overview ? <><Card className="space-y-3 p-4"><p role="alert">Tes amis sont indisponibles pour le moment.</p><Button disabled={busy} onClick={() => void retry()}>Réessayer</Button></Card><ReceivedDuelsSection overview={duelsOverview} /></> : <>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3 p-4"><h2 className="text-lg font-semibold">Demandes d’amis <span className="text-brand-link">{overview.received.length}</span></h2>
          {overview.received.length === 0 ? <p className="text-muted-foreground">Aucune demande pour le moment.</p> : <ul className="space-y-2">{overview.received.map(request => <FriendRowV1 key={request.requestId} username={request.username}>{action("Accepter", request.username, acceptFriendV1, request.requestId)}{action("Refuser", request.username, declineFriendV1, request.requestId, true)}</FriendRowV1>)}</ul>}
        </Card>
        <Card className="space-y-3 p-4"><h2 className="text-lg font-semibold">Demandes envoyées <span className="text-brand-link">{overview.sent.length}</span></h2>
          {overview.sent.length === 0 ? <p className="text-muted-foreground">Aucune demande en attente.</p> : <ul className="space-y-2">{overview.sent.map(request => <FriendRowV1 key={request.requestId} username={request.username}><span className="text-xs text-muted-foreground">En attente</span>{action("Annuler", request.username, cancelFriendV1, request.requestId, true)}</FriendRowV1>)}</ul>}
        </Card>
      </div>
      <ReceivedDuelsSection overview={duelsOverview} />
      <Card className="space-y-3 p-4 sm:p-5"><h2 className="text-lg font-semibold">Mes amis <span className="text-brand-link">{overview.friends.length}</span></h2>
        {overview.friends.length === 0 ? <p className="text-muted-foreground">Ton cercle commence ici. Trouve ton premier ami !</p> : <ul className="grid gap-3 sm:grid-cols-2">{overview.friends.map(friend => <FriendRowV1 key={friend.username} username={friend.username}><span className="text-xs text-muted-foreground">Ami</span><ChallengeDuelV1 username={friend.username} />{action("Retirer", friend.username, removeFriendUiV1, friend.username, true)}</FriendRowV1>)}</ul>}
      </Card>
    </>}
    <DuelsOverview overview={duelsOverview} />
  </main>;
}
