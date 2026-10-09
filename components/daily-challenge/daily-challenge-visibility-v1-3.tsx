"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { dailyChallengeVisibilityActionV13 } from "@/app/protected/daily-challenge/actions";

export function DailyChallengeVisibilityV13({ initialVisible }: { initialVisible: boolean | null }) {
  const [visible, setVisible] = useState(initialVisible);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  function change(next: boolean) {
    startTransition(async () => {
      setMessage("");
      try {
        const result = await dailyChallengeVisibilityActionV13(next);
        if (result.error) { setMessage(result.error); return; }
        setVisible(result.visible);
        setMessage("Préférence enregistrée.");
        router.refresh();
      } catch { setMessage("Impossible d’enregistrer la préférence. Réessaie."); }
    });
  }
  return <section aria-label="Confidentialité du classement" className="space-y-2 rounded-card border border-card-border p-4 text-sm">
    <p>Ton résultat peut apparaître dans le classement du lendemain. Ton pseudonyme public Eurésia est masqué par défaut ; tu peux choisir de l’afficher ou de le masquer à tout moment.</p>
    <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" checked={visible === true} disabled={pending || visible === null} onChange={event => change(event.target.checked)} className="size-4 accent-[var(--brand-primary)]" />Afficher mon pseudonyme dans le classement</label>
    <p className="text-xs text-muted-foreground">Masqué, ton résultat reste classé sous « Joueur masqué ». Termine avant minuit, heure de Paris, pour figurer au classement.</p>
    {visible === null ? <p role="status">Ta préférence est momentanément indisponible. Recharge la page pour la modifier.</p> : null}
    {message ? <p role="status" aria-live="polite">{message}</p> : null}
  </section>;
}
