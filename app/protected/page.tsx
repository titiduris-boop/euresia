import { hasActiveExpressSessionV1 } from "@/lib/learning/express-entry-v1";
import { Suspense } from "react";
import { HomeOverview } from "@/components/home/home-overview";
import { getPlayerProgressionV1 } from "@/lib/progression/player-progression-v1";
import { getPlayerKnowledgeV1 } from "@/lib/progression/player-knowledge-v1";
import { presentProductKnowledgeCounts } from "@/lib/progression/product-knowledge-presentation-v1";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";

function HomeLoading() {
  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-8" aria-busy="true">
      <p className="text-sm text-muted-foreground" role="status">Chargement de ton profil...</p>
      <div aria-hidden="true" className="mt-5 space-y-4">
        <div className="h-9 w-3/4 rounded-control bg-muted" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-40 rounded-card bg-muted" />
          <div className="h-40 rounded-card bg-muted" />
        </div>
        <div className="h-24 rounded-card bg-muted" />
      </div>
    </main>
  );
}

async function HomeContent() {
  await requirePlayerEntryV1();
  // Knowledge must use the progression snapshot's asOf; session state is independent.
  const [player, hasActiveSession] = await Promise.all([
    (async () => {
      const progression = await getPlayerProgressionV1();
      const knowledge = await getPlayerKnowledgeV1(progression.asOf);
      return presentProductKnowledgeCounts(progression, knowledge);
    })(),
    hasActiveExpressSessionV1(),
  ]);
  return <HomeOverview progression={player} hasActiveSession={hasActiveSession} />;
}

export default function ProtectedPage() {
  return <Suspense fallback={<HomeLoading />}><HomeContent /></Suspense>;
}
