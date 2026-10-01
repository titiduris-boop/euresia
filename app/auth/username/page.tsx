import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getPlayerEntryV1 } from "@/lib/auth/player-entry-v1";
import { UsernameFormV1 } from "@/components/username-form-v1";
async function Content() {
  const entry = await getPlayerEntryV1();
  if (!entry.identity || entry.identity.identityComplete) redirect(entry.destination);
  return <UsernameFormV1 />;
}
export default function Page() { return <Suspense fallback={<p role="status">Chargement…</p>}><Content /></Suspense>; }
