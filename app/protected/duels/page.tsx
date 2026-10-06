import { Suspense } from "react";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getDuelsOverviewV1 } from "@/lib/social/duels-v1";
import { DuelsOverview } from "@/components/duels/duels-overview";
async function Content({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  await requirePlayerEntryV1("/protected/duels");
  let overview = null;
  try { overview = await getDuelsOverviewV1(); } catch { /* Controlled retry. */ }
  return <DuelsOverview overview={overview} created={(await searchParams).created === "1"} />;
}
export default function Page({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  return <Suspense fallback={<main className="px-4 pt-16" aria-busy="true">Chargement de tes duels…</main>}><Content searchParams={searchParams} /></Suspense>;
}
