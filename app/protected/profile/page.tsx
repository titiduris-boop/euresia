import { Suspense } from "react";
import { ProfileOverviewV1 } from "@/components/profile/profile-overview-v1";
import { getProfileV1 } from "@/lib/profile/profile-v1";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { RewardCelebrationHostV1 } from "@/components/rewards/reward-celebration-host-v1";
import { getDeepAnalysisStateV1_6 } from '@/lib/learning/diagnostic-two-stage-v1-6';
import { DeepAnalysisCardV1_6 } from '@/components/profile/deep-analysis-card-v1-6';
import Link from "next/link";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";

async function ProfileContent() {
  await requirePlayerEntryV1("/jeu/profil");
  const [profile, analysis] = await Promise.all([getProfileV1(), getDeepAnalysisStateV1_6()]);
  const { data: { user } } = await getRequestUserV1();
  return <><RewardCelebrationHostV1 />{user?.is_anonymous && <aside className="mx-auto max-w-6xl px-4 pt-6 sm:px-6"><div className="rounded-card border border-card-border bg-card p-5"><h2 className="font-bold">Garde ta progression, même si tu changes d’appareil</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Associe un e-mail vérifié quand tu le souhaites. Sans cette association, ton profil reste lié à la session de ce navigateur.</p><Link href="/auth/secure-profile" className="progression-link mt-3 inline-flex min-h-11 items-center">Sécuriser ma progression</Link></div></aside>}<ProfileOverviewV1 profile={profile} analysis={<DeepAnalysisCardV1_6 status={analysis.status} />} /></>;
}

export default function ProfilePage() {
  return <Suspense fallback={<main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8" aria-busy="true"><p role="status" className="text-sm text-muted-foreground">Chargement de ton profil…</p></main>}><ProfileContent /></Suspense>;
}
