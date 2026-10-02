import Link from "next/link";
export default function NotFound() {
  return <main className="mx-auto w-full max-w-xl space-y-4 px-5 py-10">
    <h1 className="text-2xl font-semibold">Cette page est indisponible</h1>
    <p>Reviens à l’accueil pour retrouver ton parcours.</p>
    <Link className="progression-link" href="/auth/continue">Retour à l’accueil</Link>
  </main>;
}
