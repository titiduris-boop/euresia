import { Suspense } from "react";
import Link from "next/link";
import { safeInternalDestination } from "@/lib/auth/routing-v1";

type Props = { searchParams: Promise<{ next?: string | string[] }> };
async function ConfirmationContent({ searchParams }: Props) {
  const query = await searchParams;
  const next = safeInternalDestination(typeof query.next === "string" ? query.next : null);
  return <section className="space-y-4 rounded-xl border bg-card p-6">
    <h1 className="text-2xl font-bold">Vérifie ta boîte mail</h1>
    <p className="text-sm leading-6">Vérifie ta boîte mail pour confirmer ton compte. Tu pourras ensuite choisir ton pseudo.</p>
    <Link className="progression-link" href={`/auth/login?next=${encodeURIComponent(next)}`}>Se connecter</Link>
  </section>;
}
export default function Page(props: Props) {
  return <Suspense fallback={<p role="status">Préparation de la confirmation…</p>}><ConfirmationContent {...props} /></Suspense>;
}
