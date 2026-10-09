import { Suspense } from "react";
import Link from "next/link";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { YesterdayLeaderboardV13 } from "@/components/daily-challenge/daily-challenge-leaderboard-v1-3";
import { DailyChallengeVisibilitySettingsV13 } from "@/components/daily-challenge/daily-challenge-visibility-settings-v1-3";

async function Content() {
  await requirePlayerEntryV1("/protected/daily-challenge/leaderboard");
  return <main className="mx-auto max-w-2xl space-y-4 px-4 pb-8 pt-16">
    <h1 className="text-2xl font-bold">Classement d’hier</h1>
    <Link className="progression-link inline-flex min-h-11 items-center" href="/protected/daily-challenge">Retour au Défi du jour</Link>
    <Suspense fallback={<p role="status">Chargement du classement…</p>}><YesterdayLeaderboardV13 /></Suspense>
    <Suspense fallback={<p role="status">Chargement de ta préférence…</p>}><DailyChallengeVisibilitySettingsV13 /></Suspense>
  </main>;
}
export default function Page() { return <Suspense fallback={<p className="px-4 pt-16" role="status">Chargement…</p>}><Content /></Suspense>; }
