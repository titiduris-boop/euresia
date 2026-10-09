import { hasActiveExpressSessionV1 } from "@/lib/learning/express-entry-v1";
import { Suspense } from "react";
import { HomeOverview } from "@/components/home/home-overview";
import { getPlayerProgressionV1 } from "@/lib/progression/player-progression-v1";
import { getPlayerKnowledgeV1 } from "@/lib/progression/player-knowledge-v1";
import { presentProductKnowledgeCounts } from "@/lib/progression/product-knowledge-presentation-v1";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getDailyChallengeResultV1, getDailyChallengeStateV1, calculateDailyChallengeV1 } from "@/lib/daily-challenge/daily-challenge-v1";
import { RewardCelebrationHostV1 } from "@/components/rewards/reward-celebration-host-v1";
import { YesterdayLeaderboardV13 } from "@/components/daily-challenge/daily-challenge-leaderboard-v1-3";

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
  const [player, hasActiveSession, challengeState] = await Promise.all([
    (async () => {
      const progression = await getPlayerProgressionV1();
      const knowledge = await getPlayerKnowledgeV1(progression.asOf);
      return presentProductKnowledgeCounts(progression, knowledge);
    })(),
    hasActiveExpressSessionV1(),
    getDailyChallengeStateV1().catch((): Record<string, unknown> => ({ status: "unavailable" })),
  ]);
  let dailyChallenge: { status?: string; score?: number; medal?: string | null } = { status: String(challengeState.status ?? "available") };
  if (challengeState.status === "completed" && typeof challengeState.runId === "string") {
    try {
      const result = await getDailyChallengeResultV1(challengeState.runId);
      const questions = Array.isArray(result.questions) ? result.questions as { isCorrect?: boolean }[] : [];
      const summary = calculateDailyChallengeV1(questions.map(question => question.isCorrect === true));
      dailyChallenge = { status: "completed", score: summary.score, medal: summary.medal === "gold" ? "Or" : summary.medal === "silver" ? "Argent" : summary.medal === "bronze" ? "Bronze" : null };
    } catch { dailyChallenge = { status: "unavailable" }; }
  }
  return <><RewardCelebrationHostV1 /><HomeOverview progression={player} hasActiveSession={hasActiveSession} dailyChallenge={dailyChallenge} yesterdayPodium={<Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Chargement du podium…</p>}><YesterdayLeaderboardV13 compact embedded /></Suspense>} /></>;
}

export default function ProtectedPage() {
  return <Suspense fallback={<HomeLoading />}><HomeContent /></Suspense>;
}
