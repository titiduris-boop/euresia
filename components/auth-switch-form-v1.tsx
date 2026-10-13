"use client";
import { useActionState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { confirmAuthSwitchV1 } from "@/app/auth/confirm-switch/actions";
export function AuthSwitchFormV1({ fields }: { fields: Record<string, string> }) {
  const [state, action, pending] = useActionState(confirmAuthSwitchV1, { error: "" });
  useEffect(() => { if (state.redirectTo) window.location.assign(state.redirectTo); }, [state.redirectTo]);
  return <section className="space-y-5 rounded-card border border-card-border bg-card p-6"><h1 className="text-[28px] font-bold">Changer de profil ?</h1><p className="text-sm leading-6">Ce lien peut te connecter à un autre compte. Tu quitteras ton profil actuel ; les progressions ne seront pas fusionnées. Aucun XP, score, ami ou historique ne sera transféré.</p><form action={action} className="space-y-4">{Object.entries(fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}<p role="alert" className="text-sm">{state.error}</p><Button disabled={pending} className="min-h-11 w-full" type="submit">{pending ? "Vérification…" : "Confirmer la connexion"}</Button></form><Link className="progression-link block" href="/auth/continue">Continuer avec mon profil</Link></section>;
}
