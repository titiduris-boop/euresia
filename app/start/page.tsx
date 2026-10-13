import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getPlayerEntryV1 } from "@/lib/auth/player-entry-v1";
import { AnonymousStartFormV1 } from "@/components/anonymous-start-form-v1";
import { PremiumAuthShellV1 } from "@/components/auth/premium-auth-shell-v1";
import { anonymousPreviewReadOnlyV1 } from "@/lib/auth/anonymous-config-v1";

async function StartContent() {
  const entry = await getPlayerEntryV1();
  if (entry.identity) redirect(entry.destination);
  if (process.env.ANONYMOUS_PLAY_ENABLED !== "1") redirect("/auth/login");

  return (
    <PremiumAuthShellV1 variant="start">
      <AnonymousStartFormV1 canCreate={!anonymousPreviewReadOnlyV1()} />
    </PremiumAuthShellV1>
  );
}

export default function StartPage() {
  return <Suspense fallback={<p role="status" className="p-6 text-sm">Chargement…</p>}><StartContent /></Suspense>;
}
