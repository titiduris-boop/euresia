import { Suspense } from "react";
import { HomeOverview } from "@/components/home/home-overview";
import { getPlayerProgressionV1 } from "@/lib/progression/player-progression-v1";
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
  return <HomeOverview progression={progression} />;
}

export default function ProtectedPage() {
  return <Suspense fallback={<HomeLoading />}><HomeContent /></Suspense>;
}
