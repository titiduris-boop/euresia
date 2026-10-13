"use client";
import { useEffect, useId, useRef } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
export function AnonymousSessionWarningV1({ logout = false, onCancel, onConfirm }: { logout?: boolean; onCancel: () => void; onConfirm: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => { const element = dialog.current; element?.showModal(); return () => element?.close(); }, []);
  return <dialog ref={dialog} aria-labelledby={titleId} onCancel={e => { e.preventDefault(); onCancel(); }} className="w-[calc(100%-2rem)] max-w-md rounded-card border border-card-border bg-card p-6 text-foreground shadow-xl backdrop:bg-black/60">
    <h2 id={titleId} className="text-xl font-bold">{logout ? "Avant de te déconnecter" : "Changer de profil ?"}</h2>
    <p className="mt-3 text-sm leading-6">{logout ? "Si tu te déconnectes sans associer une adresse e-mail vérifiée, tu risques de ne plus pouvoir retrouver cette progression." : "Tu vas quitter ton profil actuel pour te connecter à un autre compte. Les deux progressions ne seront pas fusionnées : aucun XP, score, ami ou historique ne sera transféré."}</p>
    {logout && <Link className="mt-3 block text-sm font-semibold text-brand-link underline" href="/auth/secure-profile">Sécuriser ma progression</Link>}
    <div className="mt-5 flex flex-col gap-3"><Button autoFocus variant="outline" onClick={onCancel}>Continuer avec mon profil</Button><Button onClick={onConfirm}>{logout ? "Me déconnecter" : "Confirmer la connexion"}</Button></div>
  </dialog>;
}
