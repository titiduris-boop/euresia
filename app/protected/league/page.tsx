import { Suspense } from "react";
import { WeeklyLeagueOverview } from "@/components/league/weekly-league-overview";
import { getWeeklyLeagueV1 } from "@/lib/gamification/weekly-league-v1";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";

async function LeagueContent() {
  await requirePlayerEntryV1("/protected/league");
  return <WeeklyLeagueOverview league={await getWeeklyLeagueV1()} />;
}

export default function LeaguePage() {
  return <Suspense fallback={<main className="mx-auto max-w-3xl px-5 py-8" aria-busy="true"><p role="status">Chargement de ta ligue...</p></main>}><LeagueContent /></Suspense>;
}
