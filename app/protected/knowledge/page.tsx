import { Suspense } from "react";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { loadEditorialMissionCandidates } from "@/lib/learning/session-candidates-v1";
import { planReviewSessionV1 } from "@/lib/learning/review-session-planner-v1";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getPlayerKnowledgeV1 } from "@/lib/progression/player-knowledge-v1";
import { parseKnowledgeFilter, parseKnowledgeDomain } from "@/lib/progression/knowledge-presentation-v1";
import { KnowledgeOverview } from "@/components/knowledge/knowledge-overview";

async function ReviewPriorityBanner() {
  // Independent streaming island: expensive candidate planning must not
  // block the Knowledge list when the player clicks the sidebar.
  const { data: { user } } = await getRequestUserV1();
  if (!user) return null;
  try {
    const now = new Date();
    const candidates = await loadEditorialMissionCandidates({
      admin: createAdminClient(), userId: user.id, now,
    });
    const count = planReviewSessionV1({
      candidates, now: now.toISOString(), globalRating: 300,
    }).eligibleCount;
    if (count <= 0) return null;
    return <section className="mx-auto mb-3 flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-3 rounded-card border border-card-border bg-card px-4 py-3 text-sm sm:px-6">
      <p className="font-medium">{count} notions méritent ton attention</p>
      <Link href="/jeu/revisions" className="progression-link min-h-11 rounded-control border px-4">Réviser mes priorités</Link>
    </section>;
  } catch (error) {
    console.error("Review priority unavailable",error instanceof Error ? error.message : "Unknown");
    return null;
  }
}

type Props = { searchParams: Promise<{ filter?: string | string[]; domain?: string | string[] }> };
async function KnowledgeContent({ searchParams }: Props) {
  await requirePlayerEntryV1("/jeu/savoirs");
  const query = await searchParams;
  const knowledge = await getPlayerKnowledgeV1();
  return <>
    <KnowledgeOverview knowledge={knowledge} filter={parseKnowledgeFilter(query.filter)} domain={parseKnowledgeDomain(query.domain, knowledge.nodes.map(n=>n.domain.slug))} reviewEligibleCount={0} />
    <Suspense fallback={null}><ReviewPriorityBanner /></Suspense>
  </>;
}
export default function KnowledgePage(props: Props) {
  return <Suspense fallback={<p role="status" className="p-5">Chargement de tes connaissances…</p>}><KnowledgeContent {...props} /></Suspense>;
}
