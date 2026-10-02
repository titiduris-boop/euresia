import Link from "next/link";
export default function NotFound() {
  return <main className="mx-auto w-full max-w-xl space-y-4 rounded-card border border-card-border bg-card p-4 my-5 text-sm">
    <h1 className="text-[28px] font-semibold leading-tight">Cette page est indisponible</h1>
    <p>Reviens à l’accueil pour retrouver ton parcours.</p>
    <Link className="progression-link" href="/auth/continue">Retour à l’accueil</Link>
  </main>;
}
