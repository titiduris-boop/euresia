import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getPlayerKnowledgeV1 } from "@/lib/progression/player-knowledge-v1";

type Props = { params: Promise<{ nodePath: string[] }> };
async function TrainingContent({ params }: Props) {
  const { nodePath } = await params;
  await requirePlayerEntryV1(`/protected/knowledge/train/${nodePath.join("/")}`);
  if (nodePath.length !== 4) notFound();
  const knowledge = await getPlayerKnowledgeV1();
  const node = knowledge.nodes.find((n) => n.domain.slug === nodePath[0] && n.theme.slug === nodePath[1]
    && n.chapter.slug === nodePath[2] && n.slug === nodePath[3]);
  if (!node?.missionId) notFound();
  // Navigation only. Existing Mission APIs own start, answers, completion and rewards.
  if (node.activeSessionId) redirect(`/express/continue?sessionId=${encodeURIComponent(node.activeSessionId)}`);
  return redirect(`/missions/${encodeURIComponent(node.missionId)}`);
}
export default function TrainingPage(props: Props) {
  return <Suspense fallback={<p role="status" className="p-5">Préparation de l’entraînement…</p>}><TrainingContent {...props} /></Suspense>;
}
