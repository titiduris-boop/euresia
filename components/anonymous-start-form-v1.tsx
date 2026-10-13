"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Check, LockKeyhole, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { beginAnonymousV1 } from "@/lib/auth/anonymous-operations-v1";
import { claimUsernameAction } from "@/app/auth/username/actions";

export function AnonymousStartFormV1({ canCreate = true }: { canCreate?: boolean }) {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !canCreate) return;
    pending.current = true;
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const begin = async () => {
      const result = await beginAnonymousV1(createClient().auth, String(form.get("username") ?? ""), true);
      if (result.error) { setError(result.error); return; }
      if (result.reused && !result.isAnonymous) {
        window.location.assign("/auth/continue");
        return;
      }
      const claim = await claimUsernameAction({ error: "" }, form);
      if (claim.error) setError(claim.error);
      if (claim.redirectTo) window.location.assign(claim.redirectTo);
    };
    try {
      // Reuse the saved Supabase session before claiming a name, including on retry.
      if (navigator.locks) await navigator.locks.request("euresia-anonymous-start-v1", begin);
      else await begin();
    } catch {
      setError("Ton profil n’a pas pu être confirmé. Réessaie : ta session déjà ouverte sera conservée.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="start-title" className="relative overflow-hidden rounded-[30px] border border-white/[0.13] bg-[#101A35]/95 px-5 py-7 shadow-[0_30px_95px_-45px_rgba(45,57,140,0.65)] sm:px-10 sm:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-violet-500/10 blur-3xl" />
      <div className="relative">
        <div className="mb-7 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-violet-200">
            <Sparkles size={14} aria-hidden="true" /> Accès instantané
          </span>
          <span className="text-xs font-semibold text-slate-400">100 % gratuit</span>
        </div>

        <h1 id="start-title" className="text-[clamp(2rem,4vw,2.65rem)] font-extrabold leading-[1.13] tracking-[-0.045em] text-white">
          Bienvenue sur Eurésia.
        </h1>
        <p className="mt-3 max-w-[440px] text-sm leading-7 text-slate-300 sm:text-base">
          Choisis ton pseudo. Dans quelques secondes, ta première découverte commence.
        </p>

        <form onSubmit={submit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="username" className="mb-2.5 block text-sm font-bold text-slate-100">Ton pseudo</label>
            <div className="relative">
              <UserRound size={20} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="username"
                name="username"
                type="text"
                required
                minLength={3}
                maxLength={20}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Ex. Curieux42"
                disabled={busy || !canCreate}
                aria-invalid={Boolean(error)}
                aria-describedby="pseudo-hint pseudo-error"
                className="min-h-[58px] w-full rounded-2xl border border-[#3A4769] bg-[#0A132B] py-3.5 pl-12 pr-4 text-base font-semibold text-white placeholder:font-normal placeholder:text-slate-500 transition focus-visible:border-violet-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/30 disabled:cursor-not-allowed disabled:opacity-60"
                onChange={() => { if (error) setError(""); }}
              />
            </div>
            <p id="pseudo-hint" className="mt-2.5 text-xs leading-5 text-slate-400">
              De 3 à 20 caractères : lettres, chiffres et underscore (_).
            </p>
            <p id="pseudo-error" role="alert" aria-live="polite" className="mt-2 text-sm font-medium text-rose-300">{error}</p>
          </div>

          <button
            type="submit"
            disabled={busy || !canCreate}
            className="inline-flex min-h-[56px] w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-5 py-3.5 text-base font-bold text-white shadow-[0_12px_32px_-12px_rgba(104,81,255,0.8)] transition duration-200 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101A35] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
          >
            {busy ? "Ouverture de ton profil…" : "Commencer à jouer"}
            {!busy && <ArrowRight size={20} aria-hidden="true" />}
          </button>
        </form>

        {!canCreate && <p role="status" className="mt-4 rounded-xl border border-amber-300/25 bg-amber-300/10 p-3 text-sm leading-6 text-amber-100">Cette prévisualisation est en lecture seule. Le démarrage avec un pseudo sera disponible en production.</p>}

        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4">
          <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
            <Check size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-white">Sans e-mail, sans mot de passe</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">Ta progression est sauvegardée sur ton profil lié à ce navigateur. Tu pourras la sécuriser par e-mail plus tard.</p>
          </div>
        </div>

        <div className="mt-6 border-t border-white/10 pt-5 text-center">
          <p className="text-sm text-slate-300">
            Tu as déjà un compte ?{" "}
            <Link href="/auth/login" className="font-bold text-violet-200 underline decoration-violet-400/50 underline-offset-4 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
              Se connecter
            </Link>
          </p>
          <p className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-400">
            <LockKeyhole size={14} aria-hidden="true" />
            Ton pseudo seul ne permet pas de récupérer ton profil.
          </p>
          <nav aria-label="Informations légales" className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-500">
            <Link href="/confidentialite" className="underline underline-offset-4 hover:text-slate-200">Confidentialité</Link>
            <Link href="/mentions-legales" className="underline underline-offset-4 hover:text-slate-200">Mentions légales</Link>
          </nav>
        </div>
      </div>
    </section>
  );
}
