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
    </main>
  );
}

async function HomeContent() {
  await requirePlayerEntryV1();
  const progression = await getPlayerProgressionV1();
  const knowledge = await getPlayerKnowledgeV1(progression.asOf);
  return <HomeOverview progression={presentProductKnowledgeCounts(progression, knowledge)} hasActiveSession={await hasActiveExpressSessionV1()} />;
}

export default function ProtectedPage() {
  return <Suspense fallback={<HomeLoading />}><HomeContent /></Suspense>;
}
