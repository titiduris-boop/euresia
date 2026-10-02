import { Suspense } from "react";
import { ProgressionOverview } from "@/components/progression/progression-overview";
import { getPlayerProgressionV1 } from "@/lib/progression/player-progression-v1";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";

function ProgressionLoading() {
  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-8" aria-busy="true">
      <p className="text-sm text-muted-foreground" role="status">Chargement de ta progression...</p>
    </main>
  );
}

async function ProgressionContent() {
  await requirePlayerEntryV1("/protected/progression");
  const progression = await getPlayerProgressionV1();
  return <ProgressionOverview progression={progression} />;
}

export default function ProgressionPage() {
  return <Suspense fallback={<ProgressionLoading />}><ProgressionContent /></Suspense>;
}
