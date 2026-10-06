import { Suspense } from "react";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getFriendsOverviewV1 } from "@/lib/social/friends-v1";
import { getDuelsOverviewV1 } from "@/lib/social/duels-v1";
import { FriendsOverview } from "@/components/friends/friends-overview";

async function SocialContent() {
  await requirePlayerEntryV1("/protected/social");
  const [friends, duels] = await Promise.allSettled([getFriendsOverviewV1(), getDuelsOverviewV1()]);
  return <FriendsOverview initialOverview={friends.status === "fulfilled" ? friends.value : null} duelsOverview={duels.status === "fulfilled" ? duels.value : null} />;
}
export default function SocialPage() {
  return <Suspense fallback={<main className="mx-auto max-w-5xl px-4 pt-16" aria-busy="true"><p role="status">Chargement de Social…</p></main>}><SocialContent /></Suspense>;
}
