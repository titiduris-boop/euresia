"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="mx-auto w-full max-w-xl space-y-4 rounded-card border border-card-border bg-card p-4 my-5 text-sm">
    <h1 className="text-[28px] font-semibold leading-tight">Cet écran est momentanément indisponible</h1>
    <p role="alert">Réessaie dans un instant pour retrouver ton parcours.</p>
    <Button className="min-h-11 w-full" onClick={reset}>Réessayer</Button>
    <Link className="progression-link" href="/auth/continue">Retour à l’accueil</Link>
  </section>;
}
