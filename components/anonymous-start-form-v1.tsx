"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { beginAnonymousV1 } from "@/lib/auth/anonymous-operations-v1";
import { claimUsernameAction } from "@/app/auth/username/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export function AnonymousStartFormV1({ canCreate = true }: { canCreate?: boolean }) {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (pending.current) return;
    if (!canCreate) return;
    pending.current = true; setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const begin = async () => {
      const result = await beginAnonymousV1(createClient().auth, String(form.get("username") ?? ""), true);
      if (result.error) { setError(result.error); return; }
      if (result.reused && !result.isAnonymous) { window.location.assign("/auth/continue"); return; }
      const claim = await claimUsernameAction({ error: "" }, form);
      if (claim.error) setError(claim.error);
      if (claim.redirectTo) window.location.assign(claim.redirectTo);
    };
    try {
      // Serialize attempts across tabs on browsers supporting Web Locks. Supabase
      // persists its cookie session before the username claim, including on retry.
      if (navigator.locks) await navigator.locks.request("euresia-anonymous-start-v1", begin);
      else await begin();
    } catch { setError("Ton profil n’a pas pu être confirmé. Réessaie ; une session déjà ouverte sera conservée."); }
    finally { pending.current = false; setBusy(false); }
  }
  return <section className="space-y-5 rounded-card border border-card-border bg-card p-6 shadow-lg"><h1 className="text-[28px] font-bold leading-tight">Bienvenue sur Eurésia</h1><p className="text-sm leading-6 text-muted-foreground">Choisis ton pseudo et commence à développer ta culture générale.</p>
    <form onSubmit={submit} className="space-y-4"><Label htmlFor="username">Ton pseudo</Label><Input id="username" name="username" required minLength={3} maxLength={20} autoComplete="username" autoCapitalize="none" spellCheck={false} className="min-h-11" aria-invalid={Boolean(error)} aria-describedby="pseudo-hint pseudo-error" />
      <p id="pseudo-hint" className="text-sm text-muted-foreground">3 à 20 caractères · lettres, chiffres et _</p><p id="pseudo-error" role="alert" aria-live="polite" className="text-sm">{error}</p><Button type="submit" disabled={busy || !canCreate} className="min-h-12 w-full">{busy ? "Ouverture de ton profil…" : "Commencer à jouer"}</Button>
    </form>{!canCreate && <p role="status" className="text-sm leading-6">Cette prévisualisation présente le nouveau parcours. Le démarrage par pseudo y est temporairement indisponible.</p>}<p className="text-sm text-muted-foreground">Aucun e-mail ni mot de passe nécessaire.</p><p className="text-xs leading-5 text-muted-foreground">Ta progression reste liée à ce navigateur. Tu pourras associer un e-mail vérifié pour la retrouver sur un autre appareil. Ton pseudo seul ne permet pas de récupérer un profil.</p><Link href="/auth/login" className="block text-sm font-semibold text-brand-link underline">J&apos;ai déjà un compte</Link><p className="text-xs leading-5"><Link className="underline" href="/confidentialite">Confidentialité</Link> · <Link className="underline" href="/mentions-legales">Mentions légales</Link></p>
  </section>;
}
