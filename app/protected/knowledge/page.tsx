import { Suspense } from "react";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getPlayerKnowledgeV1 } from "@/lib/progression/player-knowledge-v1";
import { parseKnowledgeFilter } from "@/lib/progression/knowledge-presentation-v1";
import { KnowledgeOverview } from "@/components/knowledge/knowledge-overview";

type Props = { searchParams: Promise<{ filter?: string | string[] }> };
async function KnowledgeContent({ searchParams }: Props) {
  await requirePlayerEntryV1("/protected/knowledge");
  const query = await searchParams;
  return <KnowledgeOverview knowledge={await getPlayerKnowledgeV1()} filter={parseKnowledgeFilter(query.filter)} />;
}
export default function KnowledgePage(props: Props) {
  return <Suspense fallback={<p role="status" className="p-5">Chargement de tes connaissances…</p>}><KnowledgeContent {...props} /></Suspense>;
}
