"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { submitAuthV1, startGoogleV1, type AuthModeV1 } from "@/lib/auth/auth-operations-v1";
import { safeInternalDestination } from "@/lib/auth/routing-v1";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { AnonymousSessionWarningV1 } from "@/components/anonymous-session-warning-v1";
import { anonymousSwitchV1 } from "@/lib/auth/anonymous-operations-v1";

const titles = { login: "Connexion", signup: "Créer ton compte", forgot: "Mot de passe oublié", update: "Nouveau mot de passe", magic: "Connexion par e-mail" };
const actions = { login: "Se connecter", signup: "Créer mon compte", forgot: "Envoyer le lien", update: "Enregistrer le mot de passe", magic: "Recevoir un lien de connexion" };
export function AuthFormV1({ mode }: { mode: AuthModeV1 }) {
  const pending = useRef(false);
  const [returnTo, setReturnTo] = useState("/jeu");
  useEffect(() => { setReturnTo(safeInternalDestination(new URL(window.location.href).searchParams.get("next"))); }, []);
  const entryLink = (path: string) => `${path}?next=${encodeURIComponent(returnTo)}`;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [switching, setSwitching] = useState<{ id: string; google: boolean } | null>(null);
  const confirm = mode === "signup" || mode === "update";
  const google =
    process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true" &&
    (mode === "login" || mode === "signup");
  const next = () => safeInternalDestination(new URL(window.location.href).searchParams.get("next"));
  async function submit(event: React.FormEvent) {
    event.preventDefault(); await submitEmail();
  }
  async function submitEmail(confirmedAnonymousId?: string) {
    if (pending.current) return; pending.current = true; setBusy(true); setError(null);
    const result = await submitAuthV1(createClient().auth, mode, { email, password, confirmation, origin: window.location.origin, next: next(), confirmedAnonymousId });
    if (result.confirmationRequired) setSwitching({ id: result.confirmationRequired, google: false });
    if (result.error) setError(result.error);
    if (result.sent) setSent(true);
    if (result.destination) window.location.assign(["/auth/continue", "/auth/sign-up-success"].includes(result.destination) ? `${result.destination}?next=${encodeURIComponent(next())}` : result.destination);
    pending.current = false; setBusy(false);
  }
  async function googleLogin(confirmedAnonymousId?: string) {
    if (pending.current) return; pending.current = true;
    setBusy(true); setError(null);
    try {
      const id = await anonymousSwitchV1(createClient().auth, confirmedAnonymousId);
      if (id) { setSwitching({ id, google: true }); pending.current = false; setBusy(false); return; }
    } catch { pending.current = false; setBusy(false); setError("Ta session n’a pas pu être vérifiée. Réessaie."); return; }
    const message = await startGoogleV1(createClient().auth, window.location.origin, next(), confirmedAnonymousId);
    if (message) { pending.current = false; setError(message); setBusy(false); }
  }
  return <Card><CardHeader className="p-4"><h1 className="text-[28px] font-semibold leading-tight">{titles[mode]}</h1></CardHeader><CardContent className="space-y-4 px-4 pb-4">
    {switching && <AnonymousSessionWarningV1 onCancel={() => setSwitching(null)} onConfirm={() => { const choice = switching; setSwitching(null); if (choice.google) void googleLogin(choice.id); else void submitEmail(choice.id); }} />}
    {sent ? <p role="status" className="text-sm leading-6">{mode === "magic" ? "Si un compte vérifié correspond à cette adresse, tu recevras un lien de connexion. Ouvre-le sur le navigateur où tu veux retrouver ton profil." : "Si un compte correspond à cette adresse, tu recevras un lien pour réinitialiser ton mot de passe."}</p> : <form onSubmit={submit} className="space-y-4">
      {mode !== "update" && <div className="space-y-2"><Label htmlFor="email">Email</Label><Input className="min-h-11" id="email" name="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} aria-describedby={error ? "auth-error" : undefined} /></div>}
      {mode !== "forgot" && mode !== "magic" && <div className="space-y-2"><Label htmlFor="password">Mot de passe</Label><Input className="min-h-11" id="password" name="password" type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={confirm ? 8 : undefined} required value={password} onChange={e => setPassword(e.target.value)} aria-describedby={error ? (confirm ? "auth-error password-hint" : "auth-error") : confirm ? "password-hint" : undefined} />{confirm && <p id="password-hint" className="text-sm text-muted-foreground">Au moins 8 caractères.</p>}</div>}
      {confirm && <div className="space-y-2"><Label htmlFor="confirmation">Confirmer le mot de passe</Label><Input className="min-h-11" id="confirmation" name="confirmation" type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} required value={confirmation} onChange={e => setConfirmation(e.target.value)} aria-describedby={error ? "auth-error" : undefined} /></div>}
      {mode !== "forgot" && mode !== "magic" && <Button className="min-h-11" type="button" variant="ghost" aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Masquer" : "Afficher"} le mot de passe</Button>}
      <p id="auth-error" role="alert" aria-live="polite" className="text-sm font-medium text-foreground">{error}</p>
      {mode === "signup" && <p className="text-xs leading-5 text-muted-foreground">Ton email sert à gérer ton compte et ta progression. Avant de t’inscrire, consulte notre <Link className="underline underline-offset-4" href="/confidentialite">politique de confidentialité</Link> et les <Link className="underline underline-offset-4" href="/mentions-legales">mentions légales</Link>.</p>}
      <Button className="w-full min-h-11 h-auto whitespace-normal" disabled={busy} type="submit">{busy ? "Un instant…" : actions[mode]}</Button>
    </form>}
    {google && <><p className="text-center text-sm text-muted-foreground">ou</p><Button className="w-full min-h-11 h-auto whitespace-normal" variant="outline" disabled={busy} onClick={() => void googleLogin()}>Continuer avec Google</Button></>}
    {mode === "login" && <Link className="progression-link block" href={entryLink("/auth/email-login")}>Me connecter sans mot de passe</Link>}
    {mode === "login" && <><Link className="progression-link" href="/auth/forgot-password">Mot de passe oublié ?</Link><p className="text-sm">Pas encore de compte ? <Link className="progression-link" href={entryLink("/auth/sign-up")}>Créer un compte</Link></p></>}
    {mode === "signup" && <p className="text-sm">Déjà un compte ? <Link className="progression-link" href={entryLink("/auth/login")}>Se connecter</Link></p>}
    {(mode === "forgot" || mode === "update" || mode === "magic") && <Link className="progression-link" href={entryLink("/auth/login")}>Retour à la connexion</Link>}
  </CardContent></Card>;
}
