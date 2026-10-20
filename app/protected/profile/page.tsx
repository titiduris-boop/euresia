import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight, ShieldCheck, Sparkles } from "lucide-react";
import { ProfileOverviewV1 } from "@/components/profile/profile-overview-v1";
import { getProfileDashboardV12 } from "@/lib/profile/profile-v1";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { RewardCelebrationHostV1 } from "@/components/rewards/reward-celebration-host-v1";
import { getDeepAnalysisStateV1_6 } from "@/lib/learning/diagnostic-two-stage-v1-6";
import { DeepAnalysisCardV1_6 } from "@/components/profile/deep-analysis-card-v1-6";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";

async function DeepAnalysisSection() {
  const analysis = await getDeepAnalysisStateV1_6();
  return <DeepAnalysisCardV1_6 status={analysis.status} nextEligibleAt={analysis.nextEligibleAt} />;
}

async function ProfileContent() {
  await requirePlayerEntryV1("/jeu/profil");
  // Profile and identity load together. Deep analysis has an independent
  // server stream and must not hold the full profile behind its RPC latency.
  const [{ profile, progression }, { data: { user } }] = await Promise.all([
    getProfileDashboardV12(), getRequestUserV1(),
  ]);

  return (
    <>
      <RewardCelebrationHostV1 />
      {user?.is_anonymous && (
        <aside aria-labelledby="save-progress-title" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[26px] border border-violet-400/20 bg-[#101A35] p-5 text-white shadow-[0_15px_45px_-30px_rgba(81,76,191,0.6)] sm:p-6">
            <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-24 size-64 rounded-full bg-violet-600/15 blur-3xl" />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-300/10 text-violet-200">
                  <ShieldCheck size={25} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <span className="mb-1.5 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-violet-200">
                    <Sparkles size={13} aria-hidden="true" /> Profil invité
                  </span>
                  <h2 id="save-progress-title" className="text-lg font-extrabold leading-snug tracking-tight text-white sm:text-xl">
                    Ton aventure mérite d&apos;être sauvegardée.
                  </h2>
                  <p className="mt-1.5 max-w-xl text-sm leading-6 text-slate-300">
                    Ajoute un e-mail vérifié pour retrouver ta progression même en changeant d&apos;appareil. C&apos;est facultatif.
                  </p>
                </div>
              </div>
              <Link
                href="/auth/secure-profile"
                className="inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-3 text-sm font-bold text-white shadow-[0_10px_28px_-12px_rgba(104,81,255,0.8)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101A35] sm:w-auto"
              >
                Sécuriser ma progression
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>
      )}
      <ProfileOverviewV1 profile={profile} progression={progression} analysis={
        <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Préparation de ton analyse…</p>}>
          <DeepAnalysisSection />
        </Suspense>
      } />
    </>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8" aria-busy="true"><p role="status" className="text-sm text-muted-foreground">Chargement de ton profil…</p></main>}>
      <ProfileContent />
    </Suspense>
  );
}
