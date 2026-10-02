"use client";
import { useActionState } from "react";
import { claimUsernameAction } from "@/app/auth/username/actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
export function UsernameFormV1() {
  const [state, action, pending] = useActionState(claimUsernameAction, { error: "" });
  return <section className="space-y-4 rounded-card border border-card-border bg-card p-4"><h1 className="text-[28px] font-bold leading-tight">Choisis ton pseudo</h1><p className="text-sm leading-6 text-muted-foreground">Ce pseudo sera visible dans les ligues et les futures fonctionnalités sociales.</p><form action={action} className="space-y-4"><Label htmlFor="username">Pseudo</Label><Input className="min-h-11" id="username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={64} aria-invalid={Boolean(state.error)} aria-describedby="username-hint username-error" /><p id="username-hint" className="text-sm text-muted-foreground">3 à 20 caractères · lettres, chiffres et _</p><p id="username-error" role="alert" aria-live="polite" className="text-sm font-medium">{state.error}</p><Button className="w-full min-h-11 h-auto whitespace-normal" type="submit" disabled={pending}>{pending ? "Vérification…" : "Continuer"}</Button></form></section>;
}
