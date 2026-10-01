import { Suspense } from "react";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getPlayerProgressionV1 } from "@/lib/progression/player-progression-v1";
import { presentBrainDomains } from "@/lib/progression/brain-presentation-v1";
import { BrainOverview } from "@/components/brain/brain-overview";

async function BrainContent() {
  await requirePlayerEntryV1();
  return <BrainOverview domains={presentBrainDomains(await getPlayerProgressionV1())} />;
}
export default function BrainPage() {
  return <Suspense fallback={<p role="status" className="p-5">Chargement de tes domaines…</p>}><BrainContent /></Suspense>;
}
