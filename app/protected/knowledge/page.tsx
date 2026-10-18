import { Suspense } from "react";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getPlayerKnowledgeV1 } from "@/lib/progression/player-knowledge-v1";
import { parseKnowledgeFilter, parseKnowledgeDomain } from "@/lib/progression/knowledge-presentation-v1";
import { KnowledgeOverview } from "@/components/knowledge/knowledge-overview";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { loadEditorialMissionCandidates } from "@/lib/learning/session-candidates-v1";
import { planReviewSessionV1 } from "@/lib/learning/review-session-planner-v1";

type Props = { searchParams: Promise<{ filter?: string | string[]; domain?: string | string[] }> };
async function KnowledgeContent({ searchParams }: Props) {
  await requirePlayerEntryV1("/jeu/savoirs");
  const query = await searchParams;
  const [{ data: { user } }, knowledge] = await Promise.all([getRequestUserV1(), getPlayerKnowledgeV1()]);
  const candidates = user ? await loadEditorialMissionCandidates({ admin: createAdminClient(), userId: user.id, now: new Date() }) : [];
  const reviewEligibleCount = planReviewSessionV1({ candidates, now: new Date().toISOString(), globalRating: 300 }).eligibleCount;
  return <KnowledgeOverview knowledge={knowledge} filter={parseKnowledgeFilter(query.filter)} domain={parseKnowledgeDomain(query.domain, knowledge.nodes.map(n=>n.domain.slug))} reviewEligibleCount={reviewEligibleCount} />;
}
export default function KnowledgePage(props: Props) {
  return <Suspense fallback={<p role="status" className="p-5">Chargement de tes connaissances…</p>}><KnowledgeContent {...props} /></Suspense>;
}
