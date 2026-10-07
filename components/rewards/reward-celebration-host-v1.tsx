"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { PROFILE_BADGE_DEFINITIONS_V1 } from "@/lib/profile/profile-presentation-v1";
import { Flame, Sparkles } from "lucide-react";

type RewardEvent = { id: string; type: "badge_unlock" | "level_up" | "streak_record"; badgeKey: string | null; fromValue: number | null; toValue: number };

export function RewardCelebrationHostV1() {
  const [events, setEvents] = useState<RewardEvent[]>([]);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const continueButton = useRef<HTMLButtonElement>(null);
  const event = events[index];

  useEffect(() => { setImageFailed(false); setImageUnavailable(false); }, [event?.id]);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/rewards/pending", { cache: "no-store" });
      if (!response.ok) throw new Error("Rewards unavailable");
      const data = await response.json() as { events?: RewardEvent[] };
      setEvents(Array.isArray(data.events) ? data.events : []);
      setIndex(0); setError(false);
    } catch { setError(true); }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (event && !element.open) element.showModal();
    if (event) requestAnimationFrame(() => continueButton.current?.focus());
    if (!event && element.open) element.close();
  }, [event]);

  async function continueQueue() {
    if (!event) return;
    setError(false);
    try {
      const response = await fetch("/api/rewards/acknowledge", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eventId: event.id }) });
      if (!response.ok) throw new Error("Ack failed");
      if (index + 1 < events.length) setIndex(index + 1);
      else { setEvents([]); setIndex(0); dialog.current?.close(); }
    } catch { setError(true); }
  }

  function onCancel(eventObject: React.SyntheticEvent<HTMLDialogElement>) {
    eventObject.preventDefault();
    void continueQueue();
  }

  const badge = event?.type === "badge_unlock" ? PROFILE_BADGE_DEFINITIONS_V1.find((definition) => definition.key === event.badgeKey) : undefined;
  const rewardImage = event?.type === "level_up" ? "/brand/rewards/v1/reward-level-up.png"
    : event?.type === "streak_record" ? "/brand/rewards/v1/reward-streak-record.png"
      : "/brand/rewards/v1/reward-badge-unlocked.png";
  const imageSrc = imageFailed ? "/brand/rewards/v1/reward-badge-unlocked.png" : badge?.asset ?? rewardImage;
  const imageAlt = badge ? badge.title : event?.type === "level_up" ? "Icône de niveau supérieur"
    : event?.type === "streak_record" ? "Icône de record de série" : "Icône de badge débloqué";
  return <>
    <dialog ref={dialog} onCancel={onCancel} aria-labelledby="reward-title" aria-describedby="reward-description" className="w-[calc(100%-2rem)] max-w-md overflow-visible rounded-3xl border border-violet-300/20 bg-[#11101b] p-0 text-white shadow-[0_25px_100px_rgba(35,20,95,.55)] backdrop:bg-slate-950/75 backdrop:backdrop-blur-sm">
      {event && <div className="relative overflow-hidden rounded-3xl p-6 text-center sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-40 rounded-full bg-violet-500/15 blur-3xl motion-safe:animate-pulse motion-reduce:animate-none" />
        <div className="relative">
          <p className="text-xs font-bold uppercase tracking-[.22em] text-violet-300">{event.type === "badge_unlock" ? "Nouveau badge" : event.type === "level_up" ? "Niveau supérieur" : "Nouveau record"}</p>
          {imageUnavailable && <div aria-hidden="true" className="mx-auto my-5 flex size-36 items-center justify-center rounded-2xl bg-violet-500/15 sm:size-48">{event.type === "streak_record" ? <Flame className="size-14 text-orange-300" /> : <Sparkles className="size-12 text-violet-200" />}</div>}
          {!imageUnavailable && <Image src={imageSrc} alt={imageAlt} width={224} height={224} onError={() => imageFailed ? setImageUnavailable(true) : setImageFailed(true)} className="mx-auto my-5 size-36 object-contain sm:size-48" />}
          <h2 id="reward-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl">{badge?.title ?? (event.type === "level_up" ? `Niveau ${event.toValue}` : `${event.toValue} jours`)}</h2>
          <p id="reward-description" className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-300">{badge?.description ?? (event.type === "level_up" ? "Ta progression continue." : "Ta plus longue série jusqu’ici.")}</p>
          {badge && <p className="mt-3 text-xs font-semibold text-emerald-300">Débloqué</p>}
          {events.length > 1 && <p className="mt-4 text-xs text-slate-400">{index + 1} / {events.length}</p>}
          {error && <p role="alert" className="mt-4 text-sm text-rose-300">Impossible d’enregistrer cette célébration. Réessaie.</p>}
          <div className="mt-7 flex flex-col gap-2">
            <button ref={continueButton} type="button" onClick={() => void continueQueue()} className="min-h-12 rounded-xl bg-violet-500 px-5 py-3 font-bold text-white transition hover:bg-violet-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-200 motion-reduce:transition-none">Continuer</button>
          </div>
        </div>
      </div>}
    </dialog>
  </>;
}
