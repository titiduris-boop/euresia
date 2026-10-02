"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="mx-auto w-full max-w-xl space-y-5 px-5 py-10">
    <h1 className="text-2xl font-semibold">Cet écran est momentanément indisponible</h1>
    <p role="alert">Réessaie dans un instant pour retrouver ton parcours.</p>
    <Button className="min-h-11 w-full" onClick={reset}>Réessayer</Button>
    <Link className="progression-link" href="/auth/continue">Retour à l’accueil</Link>
  </section>;
}
