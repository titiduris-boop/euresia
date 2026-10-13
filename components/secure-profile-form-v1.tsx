"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { createTransientAuthV1 } from "@/lib/supabase/transient-auth-v1";
import { attachAnonymousEmailV1, verifyAnonymousEmailV1 } from "@/lib/auth/anonymous-operations-v1";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export function SecureProfileFormV1({ userId, pendingEmail = "", secured = false, readOnly = false }: { userId: string; pendingEmail?: string; secured?: boolean; readOnly?: boolean }) {
  const pending = useRef(false);
  const [email, setEmail] = useState(pendingEmail);
  const [sent, setSent] = useState(Boolean(pendingEmail));
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(secured);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (pending.current) return;
    if (readOnly) return;
    pending.current = true; setBusy(true); setError("");
    const result = sent ? await verifyAnonymousEmailV1(createClient().auth, email.trim(), token, userId, createTransientAuthV1()) : await attachAnonymousEmailV1(createClient().auth, email);
    if (result.error) setError(result.error);
    if ("pending" in result && result.pending) setSent(true);
    if ("verified" in result && result.verified) setVerified(true);
    pending.current = false; setBusy(false);
  }
  return <section className="space-y-5 rounded-card border border-card-border bg-card p-6"><h1 className="text-[28px] font-bold">{verified ? "Ta progression est sécurisée" : "Sécuriser ma progression"}</h1>
    {verified ? <><p className="text-sm leading-6">Ton profil, ton pseudo et ta progression sont conservés. Sur un autre navigateur, choisis « Me connecter sans mot de passe » et utilise ton e-mail vérifié.</p><Link href="/auth/continue" className="progression-link">Continuer à jouer</Link></> : <>
      <p className="text-sm leading-6 text-muted-foreground">Associe une adresse e-mail vérifiée pour retrouver ton profil sur un autre appareil. Tu gardes ton pseudo et toute ta progression.</p>
      <form onSubmit={submit} className="space-y-4"><Label htmlFor="secure-email">Ton adresse e-mail</Label><Input id="secure-email" name="email" type="email" autoComplete="email" required value={email} disabled={sent || busy} onChange={e => setEmail(e.target.value)} className="min-h-11" />
        {sent && <><p role="status" className="text-sm leading-6">Un e-mail de vérification a été demandé. Saisis son code ici, dans ce navigateur. Ton profil sera récupérable sur un autre appareil seulement après vérification.</p><Label htmlFor="email-code">Code de vérification</Label><Input id="email-code" name="token" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required value={token} onChange={e => setToken(e.target.value)} className="min-h-11" /></>}
        <p role="alert" aria-live="polite" className="text-sm">{error}</p><Button className="w-full min-h-11" type="submit" disabled={busy || readOnly}>{busy ? "Vérification…" : sent ? "Vérifier mon e-mail" : "Recevoir le code de vérification"}</Button>
      </form>{sent && <Button variant="ghost" disabled={busy} onClick={() => { setSent(false); setToken(""); setError(""); }}>Modifier l’adresse ou demander un nouveau code</Button>}
      <Link className="progression-link block" href="/auth/login">Me connecter à un compte existant</Link><p className="text-xs leading-5 text-muted-foreground">Les progressions de deux profils ne sont jamais fusionnées automatiquement. Tu peux conserver ton profil actuel en annulant la connexion.</p><Link href="/auth/continue" className="progression-link block">Continuer sans associer d’e-mail</Link>
    </>}
  </section>;
}
