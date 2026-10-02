import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getPlayerProgressionV1 } from "@/lib/progression/player-progression-v1";
import { getPlayerKnowledgeV1 } from "@/lib/progression/player-knowledge-v1";
import { presentBrainDomains, presentBrainThemes } from "@/lib/progression/brain-presentation-v1";
import { BrainDomainOverview } from "@/components/brain/brain-domain-overview";

type Props = { params: Promise<{ domainSlug: string }> };
async function BrainDomainContent({ params }: Props) {
  const { domainSlug } = await params;
  await requirePlayerEntryV1(`/protected/brain/${domainSlug}`);
  const progression = await getPlayerProgressionV1();
  if (!progression.domains.some((d) => d.slug === domainSlug)) notFound();
  const knowledge = await getPlayerKnowledgeV1(progression.asOf);
  const domain = presentBrainDomains(progression, knowledge).find((d) => d.slug === domainSlug)!;
  const themes = presentBrainThemes(knowledge, domainSlug);
  return <BrainDomainOverview domain={domain} themes={themes} />;
}
export default function BrainDomainPage(props: Props) {
  return <Suspense fallback={<p role="status" className="p-5">Chargement du domaine…</p>}><BrainDomainContent {...props} /></Suspense>;
}
