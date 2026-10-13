"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, KeyRound, LockKeyhole, Mail, MailCheck, RefreshCcw, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createTransientAuthV1 } from "@/lib/supabase/transient-auth-v1";
import { attachAnonymousEmailV1, verifyAnonymousEmailV1 } from "@/lib/auth/anonymous-operations-v1";

type SecureProfileFormV1Props = {
  userId: string;
  pendingEmail?: string;
  secured?: boolean;
  readOnly?: boolean;
};

export function SecureProfileFormV1({ userId, pendingEmail = "", secured = false, readOnly = false }: SecureProfileFormV1Props) {
  const pending = useRef(false);
  const [email, setEmail] = useState(pendingEmail);
  const [sent, setSent] = useState(Boolean(pendingEmail));
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(secured);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || readOnly) return;

    pending.current = true;
    setBusy(true);
    setError("");

    try {
      const result = sent
        ? await verifyAnonymousEmailV1(createClient().auth, email.trim(), token, userId, createTransientAuthV1())
        : await attachAnonymousEmailV1(createClient().auth, email);

      if (result.error) setError(result.error);
      if ("pending" in result && result.pending) setSent(true);
      if ("verified" in result && result.verified) setVerified(true);
    } catch {
      setError("Une erreur s’est produite. Réessaie sans quitter cette session.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="secure-title" className="relative overflow-hidden rounded-[30px] border border-white/[0.13] bg-[#101A35]/95 px-5 py-7 shadow-[0_30px_95px_-45px_rgba(45,57,140,0.65)] sm:px-10 sm:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-blue-500/10 blur-3xl" />
      <div className="relative">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-200">
            <ShieldCheck size={14} aria-hidden="true" />
            {verified ? "Profil sécurisé" : sent ? "Vérification en cours" : "Protection du profil"}
          </span>
          {!verified && <span className="text-xs font-semibold text-slate-400">{sent ? "Étape 2 sur 2" : "Étape 1 sur 2"}</span>}
        </div>

        {verified ? (
          <div>
            <div className="mb-5 flex size-14 items-center justify-center rounded-2xl border border-emerald-300/20 bg-emerald-300/10 text-emerald-300">
              <CheckCircle2 size={29} aria-hidden="true" />
            </div>
            <h1 id="secure-title" className="text-[clamp(2rem,4vw,2.5rem)] font-extrabold leading-[1.15] tracking-[-0.045em] text-white">
              Ta progression est sécurisée !
            </h1>
            <p className="mt-4 text-sm leading-7 text-slate-300 sm:text-base">
              Ton profil, tes XP, tes badges et tes résultats sont conservés. Tu peux maintenant les retrouver sur un autre appareil avec ton adresse e-mail vérifiée.
            </p>
            <div className="mt-7 flex items-center gap-3 rounded-2xl border border-emerald-300/15 bg-emerald-300/[0.06] p-4 text-sm text-emerald-100">
              <Check size={19} aria-hidden="true" className="shrink-0" /> Même joueur, même progression.
            </div>
            <Link href="/auth/continue" className="mt-7 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-5 py-3 text-base font-bold text-white shadow-[0_12px_32px_-12px_rgba(104,81,255,0.8)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">
              Continuer à jouer <ArrowRight size={20} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-5 flex size-14 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-300/10 text-violet-200">
              {sent ? <KeyRound size={27} aria-hidden="true" /> : <LockKeyhole size={27} aria-hidden="true" />}
            </div>
            <h1 id="secure-title" className="max-w-md text-[clamp(2rem,4vw,2.5rem)] font-extrabold leading-[1.15] tracking-[-0.045em] text-white">
              {sent ? "Vérifie ton e-mail." : "Garde ta progression."}
            </h1>
            <p className="mt-3 max-w-[470px] text-sm leading-7 text-slate-300 sm:text-base">
              {sent
                ? "Entre le code reçu pour associer ton e-mail. Ton profil sera récupérable sur tes autres appareils après cette vérification."
                : "Associe ton adresse e-mail pour retrouver tes connaissances, tes XP et tes badges partout. Ton pseudo ne change pas."}
            </p>

            <div className="mt-6 flex items-center gap-2" aria-label="Étapes de sécurisation">
              <span className="h-1.5 flex-1 rounded-full bg-violet-500" />
              <span className={sent ? "h-1.5 flex-1 rounded-full bg-violet-500" : "h-1.5 flex-1 rounded-full bg-slate-700"} />
            </div>

            <form onSubmit={submit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="secure-email" className="mb-2.5 block text-sm font-bold text-slate-100">Ton adresse e-mail</label>
                <div className="relative">
                  <Mail size={19} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="secure-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    disabled={sent || busy || readOnly}
                    onChange={event => { setEmail(event.target.value); if (error) setError(""); }}
                    className="min-h-[56px] w-full rounded-2xl border border-[#3A4769] bg-[#0A132B] py-3 pl-12 pr-4 text-base text-white placeholder:text-slate-500 transition focus-visible:border-violet-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/30 disabled:opacity-65"
                    placeholder="tonadresse@exemple.fr"
                    aria-describedby={error ? "secure-error" : undefined}
                  />
                </div>
              </div>

              {sent && (
                <div className="space-y-4">
                  <div role="status" className="flex items-start gap-3 rounded-2xl border border-blue-300/20 bg-blue-300/[0.07] p-4 text-sm leading-6 text-blue-100">
                    <MailCheck size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-blue-300" />
                    <span>Un code vient d’être demandé pour cette adresse. Consulte aussi les courriers indésirables, puis saisis-le ici dans ce navigateur.</span>
                  </div>
                  <div>
                    <label htmlFor="email-code" className="mb-2.5 block text-sm font-bold text-slate-100">Code de vérification</label>
                    <input
                      id="email-code"
                      name="token"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6,8}"
                      minLength={6}
                      maxLength={8}
                      required
                      value={token}
                      onChange={event => {
                        setToken(event.target.value.replace(/\D/g, "").slice(0, 8));
                        if (error) setError("");
                      }}
                      placeholder="Saisis le code reçu"
                      aria-invalid={Boolean(error)}
                      aria-describedby="email-code-hint secure-error"
                      className="min-h-[60px] w-full rounded-2xl border border-[#3A4769] bg-[#0A132B] px-5 py-3 text-center text-[clamp(1.1rem,3.5vw,1.55rem)] font-bold tracking-[0.2em] text-white placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 transition focus-visible:border-violet-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/30"
                    />
                    <p id="email-code-hint" className="mt-2.5 text-xs leading-5 text-slate-400">
                      Le code peut contenir 6 à 8 chiffres. Les zéros au début sont conservés.
                    </p>
                  </div>
                </div>
              )}

              <p id="secure-error" role="alert" aria-live="polite" className="text-sm font-medium leading-6 text-rose-300">{error}</p>
              <button
                type="submit"
                disabled={busy || readOnly}
                className="inline-flex min-h-[56px] w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-5 py-3 text-base font-bold text-white shadow-[0_12px_32px_-12px_rgba(104,81,255,0.8)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101A35] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Un instant…" : sent ? "Vérifier mon e-mail" : "Recevoir mon code"}
                {!busy && <ArrowRight size={20} aria-hidden="true" />}
              </button>
            </form>

            {readOnly && <p role="status" className="mt-4 text-sm text-amber-200">La confirmation est indisponible sur cette prévisualisation.</p>}

            {sent && (
              <button
                type="button"
                disabled={busy}
                className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-violet-200 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 disabled:opacity-60"
                onClick={() => { setSent(false); setToken(""); setError(""); }}
              >
                <RefreshCcw size={16} aria-hidden="true" />
                Modifier l’adresse ou demander un nouveau code
              </button>
            )}

            <div className="mt-6 border-t border-white/10 pt-5">
              <p className="flex items-start gap-2 text-xs leading-5 text-slate-400">
                <ShieldCheck size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-300" />
                L&apos;association conserve ton profil actuel. Les progressions de deux comptes différents ne sont jamais fusionnées automatiquement.
              </p>
              <div className="mt-5 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Link href="/auth/continue" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-200 transition hover:text-white focus-visible:outline-none focus-visible:underline">
                  <ArrowLeft size={16} aria-hidden="true" /> Continuer sans e-mail
                </Link>
                <Link href="/auth/login" className="text-sm font-semibold text-violet-200 underline underline-offset-4 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">
                  J&apos;ai déjà un compte
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
