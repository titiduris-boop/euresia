import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlayerKnowledgeV1 } from "@/lib/progression/player-knowledge-v1";
import { calculateMissionGameplayV2, orderedExpressGameplayAnswersV2 } from "@/lib/gamification/mission-gameplay-v2";
import { Suspense } from "react";
import type { CSSProperties } from "react";
import { DomainIconV1, DOMAIN_ICONS_V1 } from "@/components/design/domain-icon-v1";
import { formatRatingDate } from "@/lib/progression/rating-history-presentation-v1";
import { RewardCelebrationHostV1 } from "@/components/rewards/reward-celebration-host-v1";
async function ReviewResultContent({ searchParams }: { searchParams: Promise<{ sessionId?: string }> }) {
  await requirePlayerEntryV1();
  const { sessionId } = await searchParams;
  const { data: { user } } = await getRequestUserV1();
  if (!sessionId || !user) redirect("/protected/review");
  const admin = createAdminClient();
  const { data: session } = await admin.from("learning_sessions").select("id,status").eq("id", sessionId).eq("user_id", user.id).eq("session_type", "review").maybeSingle();
  if (!session || session.status !== "completed") redirect("/protected/review");
  const [{ data: slots }, knowledge] = await Promise.all([
    admin.from("session_slots").select("id,position,mission_id").eq("learning_session_id", session.id).order("position"), getPlayerKnowledgeV1(),
  ]);
  const missionIds = (slots ?? []).map(slot => slot.mission_id);
  const [{ data: missions }, { data: runs }] = await Promise.all([
    admin.from("missions").select("id,title,slug").in("id", missionIds),
    admin.from("mission_runs").select("id,user_id,learning_session_id,session_slot_id,mission_id,status,correct_answers,total_answers").eq("learning_session_id", session.id).eq("user_id", user.id),
  ]);
  const [{ data: steps }, { data: attempts }] = await Promise.all([
    missionIds.length ? admin.from("mission_steps").select("id,mission_id,position,role").in("mission_id", missionIds).order("position") : Promise.resolve({ data: [], error: null }),
    runs?.length ? admin.from("attempts").select("id,user_id,mission_run_id,mission_step_id,created_at,is_correct").eq("user_id", user.id).in("mission_run_id", runs.map(run => run.id)) : Promise.resolve({ data: [], error: null }),
  ]);
  const answers = orderedExpressGameplayAnswersV2({ userId: user.id, sessionId: session.id, slots: slots ?? [], runs: runs ?? [], steps: steps ?? [], attempts: attempts ?? [] });
  const gameplay = calculateMissionGameplayV2(answers);
  const titleBySlug = new Map((missions ?? []).map(m => [m.slug, m.title]));
  const trained = knowledge.nodes.filter(node => (missions ?? []).some(m => m.slug === node.slug));
  const accuracy = gameplay.totalAnswers > 0 ? Math.round(gameplay.correctAnswers / gameplay.totalAnswers * 100) : 0;
  const contextMessage = accuracy < 50
    ? "Ces notions reviendront bientôt pour t’aider à les consolider."
    : accuracy < 80
      ? "Bonne révision. Quelques notions méritent encore un rappel."
      : "Solide révision. Tes prochains rappels ont été espacés.";
  const metrics = [
    { value: `${gameplay.correctAnswers} / ${gameplay.totalAnswers}`, label: "bonnes réponses" },
    { value: `${accuracy} %`, label: "de précision" },
    { value: `${gameplay.score.toLocaleString("fr-FR")} pts`, label: "Score" },
    { value: `Combo x${gameplay.bestCombo}`, label: "Meilleur combo" },
  ];
  return <><RewardCelebrationHostV1 /><main className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:py-12">
    <section aria-labelledby="review-result-title" className="space-y-5 rounded-2xl border border-card-border bg-card p-5 shadow-card sm:p-8">
      <header className="space-y-2"><p className="euresia-eyebrow">RÉVISION TERMINÉE</p><h1 id="review-result-title" className="foundation-h1">Révision terminée</h1></header>
      <dl aria-label="Résultat de la révision" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metrics.map(metric => <div key={metric.label} className="min-w-0 rounded-xl border border-card-border bg-background/60 p-3 sm:p-4"><dt className="text-sm leading-snug text-muted-foreground">{metric.label}</dt><dd className="mt-2 break-words text-2xl font-extrabold leading-tight tabular-nums sm:text-3xl">{metric.value}</dd></div>)}
      </dl>
      <p className="text-sm leading-relaxed text-muted-foreground">{contextMessage}</p>
    </section>

    <section aria-labelledby="review-strengthened-title" className="space-y-4">
      <h2 id="review-strengthened-title" className="foundation-h2">Notions renforcées</h2>
      <ul className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-3">{trained.map(node => <li key={node.knowledgeNodeId} style={{ "--domain-color": `var(--domain-${Object.hasOwn(DOMAIN_ICONS_V1, node.domain.slug) ? node.domain.slug : "neutral"})` } as CSSProperties} className="knowledge-node-card min-w-0 rounded-card border border-card-border bg-card p-4">
        <div className="flex min-w-0 items-start gap-3"><DomainIconV1 slug={node.domain.slug} /><div className="min-w-0"><h3 className="break-words font-semibold leading-snug">{titleBySlug.get(node.slug) ?? node.title}</h3><p className="mt-1 text-xs text-muted-foreground">{node.domain.name}</p></div></div>
        <div className="mt-3 flex flex-wrap gap-2"><span className="euresia-status-pill knowledge-state text-xs font-medium" data-state={node.currentState}>{node.stateLabel}</span>{node.reviewDue && <span className="euresia-status-pill knowledge-state text-xs font-medium" data-state="review">À revoir</span>}</div>
        <p className="mt-3 text-sm leading-relaxed">{node.reviewDue ? "À revoir maintenant" : node.nextReviewAt ? `Prochaine révision : ${formatRatingDate(node.nextReviewAt)}` : "Prochaine révision à venir"}</p>
      </li>)}</ul>
    </section>

    <nav aria-label="Actions après la révision" className="grid gap-3 sm:grid-cols-2">
      <Link href="/protected" className="inline-flex min-h-12 items-center justify-center rounded-control bg-primary px-5 py-3 text-center font-semibold text-primary-foreground no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Retour à l&apos;accueil</Link>
      <Link href="/protected/knowledge" className="inline-flex min-h-12 items-center justify-center rounded-control border border-card-border bg-card px-5 py-3 text-center font-semibold no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Voir mes connaissances</Link>
    </nav>
  </main></>;
}
export default function ReviewResultPage(props: { searchParams: Promise<{ sessionId?: string }> }) {
  return <Suspense fallback={<main className="mx-auto max-w-2xl px-4 py-8" role="status">Chargement du résultat…</main>}><ReviewResultContent {...props} /></Suspense>;
}
