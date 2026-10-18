import "server-only";
import { redirect } from "next/navigation";
import { requireAdminV1 } from "@/lib/admin/admin-access-v1";
import { createAdminClient } from "@/lib/supabase/admin";
import { calculateKnowledgeRatingV4Candidate3 } from "@/lib/learning/knowledge-rating-v4-candidate-3";
import { recommendReviewsV4 } from "@/lib/learning/review-recommendations-v4";
import type { V4Feedback } from "@/lib/learning/progression-feedback-v4";

// This module deliberately exposes no client, mutation, reward RPC or answer payload.
const RUN_LIMIT = 25;
const ATTEMPT_LIMIT = 500;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const domainJoin = "chapter:chapters(theme:themes(domain:domains(id,name,slug)))";
type EditorialDomain = { chapter: { theme: { domain: { id: string; name: string; slug: string } | null } | null } | null };
type Run = { id: string; user_id: string; mission_id: string; completed_at: string; correct_answers: number; total_answers: number };
type Mission = EditorialDomain & { id: string; title: string; description: string | null };
type Node = EditorialDomain & { id: string; title: string; base_difficulty: number; importance: number; explanation: string | null };
type KnowledgeState = { knowledge_node_id: string; mastery: number; confidence: number; current_state: string; successful_reviews: number; failed_reviews: number; last_seen_at: string | null; next_review_at: string | null };

export type MissionLabSummaryV48 = {
  id: string; title: string; domain: string; completedAt: string;
  player: string; correct: number; total: number;
};
export type MissionLabKnowledgeV48 = {
  id: string; title: string; domain: string; explanation: string | null;
  mastery: number | null; confidence: number | null; currentState: string | null;
  recordedDifficulties: number[]; recommendation: "due" | "fragile" | "uncertain" | null;
};
export type MissionLabDetailV48 = {
  summary: MissionLabSummaryV48; description: string | null; domainSlug: string;
  xp: number | null; masteryScore: number | null; reliability: number;
  feedback: V4Feedback; knowledge: MissionLabKnowledgeV48[]; warnings: string[];
  observedAt: string; attemptsCount: number; evidenceCount: number;
};
export type MissionLabV48 = {
  status: "ready" | "empty" | "error" | "invalid";
  runs: MissionLabSummaryV48[]; selected: MissionLabDetailV48 | null; message?: string;
};

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const proportion = (value: unknown): value is number => finite(value) && value >= 0 && value <= 1;
const domainOf = (row: EditorialDomain | undefined) => row?.chapter?.theme?.domain ?? null;

export async function loadMissionLabV48(requestedRun?: string): Promise<MissionLabV48> {
  // Authorization must precede validation, reads, and error recovery. Never catch redirects.
  const actor = await requireAdminV1();
  if (actor.role !== "owner" && actor.role !== "admin") redirect("/jeu");
  if (requestedRun !== undefined && !uuid.test(requestedRun)) {
    return { status: "invalid", runs: [], selected: null, message: "Sélection de mission invalide." };
  }
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.from("mission_runs")
      .select("id,user_id,mission_id,completed_at,correct_answers,total_answers")
      .eq("status", "completed").not("completed_at", "is", null)
      .order("completed_at", { ascending: false }).order("id", { ascending: false }).limit(RUN_LIMIT);
    if (error || !data) throw new Error("Mission list unavailable");
    const rawRuns = data as Run[];
    if (rawRuns.length === 0) return { status: "empty", runs: [], selected: null };

    const [missionResult, profileResult] = await Promise.all([
      admin.from("missions").select(`id,title,description,${domainJoin}`).in("id", [...new Set(rawRuns.map(r => r.mission_id))]),
      admin.from("profiles").select("id,username").in("id", [...new Set(rawRuns.map(r => r.user_id))]),
    ]);
    const missions = new Map((missionResult.error ? [] : missionResult.data as unknown as Mission[] ?? []).map(m => [m.id, m]));
    const profiles = new Map((profileResult.error ? [] : profileResult.data ?? []).map(p => [p.id, p.username as string | null]));
    const runs = rawRuns.map(r => ({
      id: r.id, title: missions.get(r.mission_id)?.title || "Titre de mission indisponible",
      domain: domainOf(missions.get(r.mission_id))?.name ?? "Domaine indisponible",
      player: profiles.get(r.user_id) || "Joueur non identifié", completedAt: r.completed_at,
      correct: r.correct_answers, total: r.total_answers,
    }));
    const runIndex = requestedRun === undefined ? 0 : rawRuns.findIndex(r => r.id === requestedRun);
    if (runIndex < 0) return { status: "invalid", runs, selected: null, message: "Cette mission ne figure pas parmi les 25 dernières missions terminées. Sélectionnez une mission de la liste." };
    const run = rawRuns[runIndex];
    const mission = missions.get(run.mission_id);
    const warnings: string[] = [];
    if (!mission) warnings.push("Les données éditoriales de la mission sont indisponibles.");
    if (profileResult.error) warnings.push("L’identification du joueur est indisponible.");

    const [attemptResult, xpResult] = await Promise.all([
      admin.from("attempts").select("knowledge_node_id,interaction_difficulty,is_correct,created_at")
        .eq("mission_run_id", run.id).eq("user_id", run.user_id)
        .order("created_at", { ascending: true }).limit(ATTEMPT_LIMIT + 1),
      admin.from("xp_events").select("amount").eq("mission_run_id", run.id)
        .eq("user_id", run.user_id).eq("event_type", "mission_completed").limit(2),
    ]);
    if (attemptResult.error || !attemptResult.data) throw new Error("Attempts unavailable");
    if (attemptResult.data.length > ATTEMPT_LIMIT) throw new Error("Attempt limit exceeded");
    const attempts = attemptResult.data;
    const xpEvents = xpResult.error ? [] : xpResult.data ?? [];
    // Missing event is not proof of 0 XP (cooldown, legacy data or partial finalization).
    const xp = xpEvents.length === 1 && finite(xpEvents[0].amount) && xpEvents[0].amount > 0 ? xpEvents[0].amount : null;
    if (xp === null) warnings.push("XP non disponibles : aucun événement XP unique et exploitable ne confirme le montant attribué.");
    if (attempts.length === 0) warnings.push("Aucune tentative disponible pour cette mission. Le résultat enregistré est conservé ; aucune estimation V4 n’est fabriquée.");
    if (attempts.length !== run.total_answers) warnings.push("Le nombre de tentatives disponibles diffère du total enregistré. Les compteurs historiques ne sont pas recalculés.");
    const nodeIds = [...new Set(attempts.map(a => a.knowledge_node_id as string).filter(Boolean))];
    const [nodeResult, stateResult] = nodeIds.length ? await Promise.all([
      admin.from("knowledge_nodes").select(`id,title,base_difficulty,importance,explanation,${domainJoin}`).in("id", nodeIds),
      admin.from("user_knowledge_states")
        .select("knowledge_node_id,mastery,confidence,current_state,successful_reviews,failed_reviews,last_seen_at,next_review_at")
        .eq("user_id", run.user_id).in("knowledge_node_id", nodeIds),
    ]) : [{ data: [], error: null }, { data: [], error: null }];
    const nodes = new Map((nodeResult.error ? [] : nodeResult.data as unknown as Node[] ?? []).map(n => [n.id, n]));
    const states = new Map((stateResult.error ? [] : stateResult.data as KnowledgeState[] ?? []).map(s => [s.knowledge_node_id, s]));
    if (nodeResult.error) warnings.push("Les connaissances éditoriales n’ont pas pu être chargées.");
    if (stateResult.error) warnings.push("Les états actuels du joueur n’ont pas pu être chargés.");
    if (nodeIds.some(id => !nodes.get(id)?.title || !domainOf(nodes.get(id))) || !domainOf(mission)) warnings.push("Certaines données éditoriales actuelles sont manquantes ; les estimations excluent les connaissances non résolues.");
    if (nodeIds.some(id => !proportion(states.get(id)?.mastery) || !proportion(states.get(id)?.confidence))) warnings.push("Certaines connaissances n’ont pas d’état courant exploitable. Aucune valeur de remplacement n’est inventée.");
    const evidence = nodeIds.flatMap(id => {
      const n = nodes.get(id), s = states.get(id), domain = domainOf(n);
      return n?.title && s && domain && proportion(s.mastery) && proportion(s.confidence) && finite(n.base_difficulty) && finite(n.importance)
        ? [{ knowledgeNodeId: id, domainId: domain.id, baseDifficulty: n.base_difficulty, importance: n.importance, mastery: s.mastery, confidence: s.confidence }] : [];
    });
    const observedAt = new Date().toISOString();
    const result = calculateKnowledgeRatingV4Candidate3(evidence);
    const recommendations = recommendReviewsV4(evidence.flatMap(e => {
      const s = states.get(e.knowledgeNodeId)!;
      return finite(s.failed_reviews) && finite(s.successful_reviews)
        ? [{ ...e, failedReviews: s.failed_reviews, successfulReviews: s.successful_reviews, lastSeenAt: s.last_seen_at, nextReviewAt: s.next_review_at }] : [];
    }), observedAt, 3);
    const recommended = new Map(recommendations.map(r => [r.knowledgeNodeId, r.reason]));
    const knowledge = nodeIds.map(id => {
      const n = nodes.get(id), s = states.get(id);
      return {
        id, title: n?.title || "Connaissance indisponible", domain: domainOf(n)?.name ?? "Domaine indisponible",
        explanation: n?.explanation ?? null, mastery: proportion(s?.mastery) ? s.mastery : null,
        confidence: proportion(s?.confidence) ? s.confidence : null, currentState: s?.current_state ?? null,
        recordedDifficulties: [...new Set(attempts.filter(a => a.knowledge_node_id === id).map(a => a.interaction_difficulty).filter(finite))],
        recommendation: recommended.get(id) ?? null,
      };
    });
    const feedback: V4Feedback = {
      headline: "Lecture expérimentale · état courant", delta: null,
      status: result.global ? "provisional" : "not_estimated",
      summary: "Le résultat de mission est historique. La maîtrise affichée utilise uniquement les états actuels des connaissances associées, sans reconstituer leur niveau au moment de la mission.",
      nextStep: recommendations.length ? "À revoir : " + recommendations.map(r => nodes.get(r.knowledgeNodeId)!.title).join(" · ") : "Aucune suggestion de révision parmi les connaissances actuellement exploitables.",
    };
    return { status: "ready", runs, selected: {
      summary: runs[runIndex], description: mission?.description ?? null, domainSlug: domainOf(mission)?.slug ?? "neutral",
      xp, masteryScore: result.global?.masteryScore ?? null, reliability: result.global?.reliability ?? 0,
      feedback, knowledge, warnings, observedAt, attemptsCount: attempts.length, evidenceCount: evidence.length,
    } };
  } catch {
    return { status: "error", runs: [], selected: null, message: "Impossible de consulter les missions réelles. Réessayez ; aucune donnée n’a été modifiée." };
  }
}
