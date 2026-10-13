import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getPlayerEntryV1 } from "@/lib/auth/player-entry-v1";
import { AnonymousStartFormV1 } from "@/components/anonymous-start-form-v1";
import { anonymousPreviewReadOnlyV1 } from "@/lib/auth/anonymous-config-v1";
async function StartContent() {
  const entry = await getPlayerEntryV1();
  if (entry.identity) redirect(entry.destination);
  if (process.env.ANONYMOUS_PLAY_ENABLED !== "1") redirect("/auth/login");
  return <main className="mx-auto w-full max-w-lg px-4 py-10"><AnonymousStartFormV1 canCreate={!anonymousPreviewReadOnlyV1()} /></main>;
}
export default function StartPage() { return <Suspense fallback={<p role="status">Chargement…</p>}><StartContent /></Suspense>; }
