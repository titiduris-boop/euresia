"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { submitDuelActionV1, syncDuelActionV1 } from "@/app/protected/duels/actions";
import type { DuelPlayStateV1 } from "@/lib/social/duels-v1";
import { QUESTION_TIME_LIMIT_SECONDS } from "@/lib/social/duel-timing-v1";
export function DuelPlayer({ initialState }: { initialState: DuelPlayStateV1 }) {
  const router = useRouter(); const [state, setState] = useState(initialState);
  const [answer, setAnswer] = useState(""); const [busy, setBusy] = useState(true); const [synced, setSynced] = useState(false);
  const [error, setError] = useState<string | null>(null); const [expired, setExpired] = useState(false);
  const [seconds, setSeconds] = useState(() => initialState.question ? Math.max(0, Math.min(initialState.question.timeLimitSeconds ?? 10, Math.ceil((Date.parse(initialState.question.expiresAt) - Date.parse(initialState.serverNow)) / 1000))) : 0); const lock = useRef(false); const heading = useRef<HTMLHeadingElement>(null);
  const q = state.question;
  // Use the DB-stored presentation duration, not a resettable client clock.
  // Pre-migration presentations can still have ten-second deadlines.
  const questionDuration = q?.timeLimitSeconds ?? QUESTION_TIME_LIMIT_SECONDS;
  const progressDegrees = synced ? Math.max(0, Math.min(360, (1 - seconds / questionDuration) * 360)) : 0;
  const focus = state.status === "active" && q !== null;
  useEffect(() => {
    let mounted = true;
    let syncing = false;
    async function syncEntry() {
      if (lock.current) return;
      syncing = true; lock.current = true; setBusy(true);
      try {
        const result = await syncDuelActionV1(initialState.duelId);
        if (!mounted) return;
        if (result.state) { setSynced(true); setState(result.state); setError(null); if (result.state.status === "completed") router.refresh(); }
        else setError(result.error);
      } catch { if (mounted) setError("Impossible de reprendre ton duel. Réessaie."); }
      finally { syncing = false; if (mounted) { lock.current = false; setBusy(false); } }
    }
    const visible = () => { if (document.visibilityState === "visible") void syncEntry(); };
    const restored = (event: PageTransitionEvent) => { if (event.persisted) void syncEntry(); };
    // Router cache and browser Back/Forward never become a second timing authority.
    void syncEntry();
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("pageshow", restored);
    return () => { mounted = false; if (syncing) lock.current = false; document.removeEventListener("visibilitychange", visible); window.removeEventListener("pageshow", restored); };
  }, [initialState.duelId, router]);
  useEffect(() => {
    if (!focus) return;
    document.documentElement.dataset.duelFocus = "true";
    return () => { delete document.documentElement.dataset.duelFocus; };
  }, [focus]);
  useEffect(() => { setAnswer(""); heading.current?.focus(); }, [q?.questionId]);
  useEffect(() => {
    if (!q || !synced) return;
    // This clock is display-only. Every transition is confirmed by PostgreSQL.
    const receivedAt = performance.now();
    const budget = Date.parse(q.expiresAt) - Date.parse(state.serverNow);
    let sent = false;
    async function expire() {
      if (lock.current || sent || document.visibilityState !== "visible") return;
      sent = true; lock.current = true; setBusy(true); setExpired(true);
      try {
        const result = await syncDuelActionV1(state.duelId);
        if (result.state) { await new Promise(resolve => setTimeout(resolve, 350)); setState(result.state); setAnswer(""); setError(null); if (result.state.status === "completed") router.refresh(); }
        else setError(result.error);
      } catch { setError("Connexion interrompue. Reprends ton duel pour synchroniser le chrono."); }
      finally { lock.current = false; setBusy(false); }
    }
    const tick = () => {
      const left = Math.max(0, Math.ceil((budget - (performance.now() - receivedAt)) / 1000));
      setSeconds(left);
      if (left === 0) void expire();
    };
    setExpired(false); tick();
    const interval = setInterval(tick, 100);
    return () => clearInterval(interval);
  }, [q, state.serverNow, state.duelId, router, synced]);
  async function reconcile() {
    if (lock.current) return; lock.current = true; setBusy(true);
    try { const result = await syncDuelActionV1(state.duelId); if (result.state) { setSynced(true); setState(result.state); setAnswer(""); setError(null); router.refresh(); } else setError(result.error); }
    catch { setError("Impossible de reprendre ton duel. Réessaie."); }
    finally { lock.current = false; setBusy(false); }
  }
  async function submitAnswer(value: string) {
    const current = state.question;
    if (!current || !synced || !value.trim() || lock.current || expired) return;
    // Protect against double-taps, slow responses and duplicate server writes.
    lock.current = true; setBusy(true); setError(null); setAnswer(value);
    const payload = current.interactionType === "qcm"
      ? { selected_option: value }
      : { value: current.interactionType === "true_false" ? value === "true" : value };
    try {
      const result = await submitDuelActionV1(state.duelId, current.questionId, payload);
      if (result.state) {
        setSynced(true); setState(result.state);
        if (result.state.question?.questionId !== current.questionId) setAnswer("");
        if (result.state.status === "completed") router.refresh();
      }
      setError(result.error);
    } catch {
      setError("Ta réponse n’a pas pu être confirmée. Reprends le duel pour vérifier ta progression.");
    } finally { lock.current = false; setBusy(false); }
  }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    void submitAnswer(answer);
  }
  if (!focus || !q) return <main className="mx-auto max-w-2xl space-y-4 px-4 pt-20"><Card className="space-y-4 p-6 text-center"><p className="text-sm font-bold uppercase tracking-[.18em] text-brand-link">Duel</p><h1 ref={heading} tabIndex={-1} className="text-2xl font-bold">{state.status === "active" ? "✓ Tes réponses sont enregistrées — tu as terminé !" : state.status === "completed" ? "Duel terminé" : "Ce duel n’est plus disponible."}</h1>{state.status === "active" && <><p className="text-lg">En attente de <strong>{state.opponentUsername}</strong></p><p className="text-muted-foreground">Le résultat apparaîtra lorsqu’il aura terminé ses 10 questions.</p><Button variant="secondary" disabled={busy} onClick={() => void reconcile()}>Actualiser</Button></>}<Button asChild><Link href="/jeu/communaute">Retour à Social</Link></Button></Card></main>;
  const options = q.interactionType === "qcm" ? q.publicPayload.options ?? [] : [{ id: "true", label: "VRAI" }, { id: "false", label: "FAUX" }];
  return <main className="duel-focus mx-auto flex min-h-[100svh] w-full max-w-[900px] flex-col gap-4 px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-16 sm:px-6 lg:pt-10">
    <header className="flex flex-wrap items-center justify-between gap-2"><Link href="/jeu/communaute" className="inline-flex min-h-11 items-center text-brand-link underline">← Retour Social</Link><p className="max-w-full break-words text-sm text-muted-foreground">Duel contre <strong className="text-foreground">{state.opponentUsername}</strong></p></header>
    <section aria-label="Progression du duel" className="sticky top-[env(safe-area-inset-top)] z-20 space-y-3 rounded-control bg-background/95 py-3 backdrop-blur">
      <div className="flex items-center justify-between gap-3"><p className="font-semibold">Question {q.position} / 10</p><span aria-hidden="true" className={`duel-timer flex size-16 shrink-0 flex-col items-center justify-center rounded-full border-4 text-xl font-bold tabular-nums ${seconds <= 3 ? "border-rose-400 text-rose-400" : "border-brand-link text-brand-link"}`} style={{ background: `conic-gradient(color-mix(in srgb, var(--brand-link) 18%, transparent) 0deg ${progressDegrees}deg, transparent ${progressDegrees}deg 360deg)` }}>{synced ? <>{seconds}<small className="text-[9px] font-medium">sec</small></> : "…"}</span><span className="sr-only" aria-live="off">Chronomètre : {seconds} secondes</span></div>
      <progress className="duel-progress h-2 w-full" value={state.answeredCount} max={10} aria-label="Questions terminées" />
    </section>
    <Card className="duel-question-card space-y-6 p-5 shadow-elevated sm:p-8"><div className="space-y-3"><p className="text-xs font-bold uppercase tracking-[.2em] text-brand-link">À toi de jouer</p><h1 ref={heading} tabIndex={-1} className="break-words text-xl font-semibold leading-relaxed outline-ring sm:text-2xl">{q.prompt}</h1></div>

      {q.interactionType === "short_answer" ? (
        <form className="space-y-5" onSubmit={submit}>
          <div>
            <label htmlFor="duel-answer" className="mb-2 block font-medium">Ta réponse</label>
            <Input className="min-h-14 text-lg" id="duel-answer" name="duel-answer" type="text" autoComplete="off"
              maxLength={500} value={answer} disabled={!synced || busy || expired} onChange={event => setAnswer(event.target.value)} />
          </div>
          <Button type="submit" className="min-h-12 w-full text-base" disabled={!synced || busy || expired || !answer.trim()}>
            {busy ? "Enregistrement…" : "Valider ma réponse"}
          </Button>
        </form>
      ) : (
        <fieldset disabled={!synced || busy || expired} className={`space-y-3 ${q.interactionType === "true_false" ? "grid grid-cols-2 gap-3 space-y-0" : ""}`}>
          <legend className="sr-only">Choisis une réponse : elle sera envoyée immédiatement</legend>
          {options.map(option => (
            <button key={option.id} type="button" onClick={() => void submitAnswer(option.id)}
              className={`duel-choice flex min-h-[56px] w-full cursor-pointer items-center gap-3 rounded-control border p-4 text-left transition-colors hover:border-brand-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-wait ${answer === option.id ? "border-brand-link bg-accent shadow-glow-brand" : "border-card-border bg-card"}`}
              disabled={!synced || busy || expired} aria-label={option.label}>
              <span aria-hidden="true" className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${answer === option.id ? "border-brand-link" : "border-muted-foreground"}`}>
                {answer === option.id && <span className="size-2.5 rounded-full bg-brand-link" />}
              </span>
              <span className={`min-w-0 break-words ${q.interactionType === "true_false" ? "text-center text-lg font-bold" : ""}`}>{option.label}</span>
            </button>
          ))}
        </fieldset>
      )}
      <p className="sr-only" role="status" aria-live="polite">{busy && !expired ? "Enregistrement de ta réponse…" : ""}</p>
    </Card>
    <p role="status" aria-live="polite" className="min-h-6 text-brand-link">{expired ? "Temps écoulé" : ""}</p>
    {error && <div className="space-y-2"><p role="alert">{error}</p><Button disabled={busy} onClick={() => void reconcile()}>Reprendre le duel</Button></div>}
  </main>;
}
