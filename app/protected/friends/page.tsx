import { Suspense } from "react";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getFriendsOverviewV1 } from "@/lib/social/friends-v1";
import { FriendsOverview } from "@/components/friends/friends-overview";

async function FriendsContent() {
  await requirePlayerEntryV1("/protected/friends");
  let overview = null;
  try { overview = await getFriendsOverviewV1(); } catch { /* Controlled retry state. */ }
  return <FriendsOverview initialOverview={overview} />;
}
export default function FriendsPage() {
  return <Suspense fallback={<main className="mx-auto max-w-4xl px-4 py-8" aria-busy="true"><p role="status">Chargement de tes amis…</p></main>}><FriendsContent /></Suspense>;
}
