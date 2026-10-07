import { Suspense } from "react";
import { ProfileOverviewV1 } from "@/components/profile/profile-overview-v1";
import { getProfileV1 } from "@/lib/profile/profile-v1";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { RewardCelebrationHostV1 } from "@/components/rewards/reward-celebration-host-v1";

async function ProfileContent() {
  await requirePlayerEntryV1("/protected/profile");
  const profile = await getProfileV1();
  return <><RewardCelebrationHostV1 /><ProfileOverviewV1 profile={profile} /></>;
}

export default function ProfilePage() {
  return <Suspense fallback={<main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8" aria-busy="true"><p role="status" className="text-sm text-muted-foreground">Chargement de ton profil…</p></main>}><ProfileContent /></Suspense>;
}
