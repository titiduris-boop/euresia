import {
  isEligibleForConsolidationV1,
  ratingToTargetDifficultyV1,
  scoreConsolidationV1,
  type MissionCandidateV1,
  type PlannedSessionSlotV1,
} from "./session-planner-v1.ts";

export type ReviewSelectionReasonV1 = "review_due" | "fragile" | "learning" | "low_confidence" | "low_mastery";
export type ReviewPlanV1 = { slots: PlannedSessionSlotV1[]; eligibleCount: number };

function reasons(candidate: MissionCandidateV1, now: string): ReviewSelectionReasonV1[] {
  const due = candidate.nextReviewAt !== null && Date.parse(candidate.nextReviewAt) <= Date.parse(now);
  const values: ReviewSelectionReasonV1[] = [];
  if (due) values.push("review_due");
  if (candidate.currentState === "fragile") values.push("fragile");
  if (candidate.currentState === "learning") values.push("learning");
  if ((candidate.confidence ?? 0) < 0.65) values.push("low_confidence");
  if ((candidate.mastery ?? 0) < 0.75) values.push("low_mastery");
  return values;
}

function priorityTier(candidate: MissionCandidateV1, now: string) {
  const why = reasons(candidate, now);
  if (why.includes("review_due")) return 5;
  if (why.includes("fragile")) return 4;
  if (why.includes("learning")) return 3;
  if (why.includes("low_confidence")) return 2;
  return 1;
}

export function planReviewSessionV1({ candidates, now, globalRating, maxSlots = 3 }: {
  candidates: MissionCandidateV1[]; now: string; globalRating: number; maxSlots?: number;
}): ReviewPlanV1 {
  // currentState is the authoritative proof that this node has user learning state.
  const eligible = candidates.filter(c => c.currentState !== null && isEligibleForConsolidationV1(c, now));
  const selected: MissionCandidateV1[] = [];
  const selectedScores = new Map<string, number>();
  const selectedDomains = new Set<string>();
  const cap = Math.max(0, Math.min(3, Math.floor(maxSlots)));
  while (selected.length < cap) {
    const ranked = eligible.filter(c => !selected.some(s => s.knowledgeNodeId === c.knowledgeNodeId))
      .map(candidate => ({ candidate, score: priorityTier(candidate, now) * 20 + scoreConsolidationV1({ candidate, now, globalRating, selectedDomainIds: selectedDomains }) }))
      .sort((a, b) => b.score - a.score || a.candidate.missionId.localeCompare(b.candidate.missionId));
    if (!ranked.length) break;
    selected.push(ranked[0].candidate);
    selectedScores.set(ranked[0].candidate.missionId, Math.round(ranked[0].score * 1000) / 1000);
    selectedDomains.add(ranked[0].candidate.domainId);
  }
  const slots = selected.map((candidate, index): PlannedSessionSlotV1 => ({
    position: index + 1, intention: "consolidation", missionId: candidate.missionId, missionSlug: candidate.missionSlug,
    knowledgeNodeId: candidate.knowledgeNodeId, domainId: candidate.domainId,
    priorityScore: selectedScores.get(candidate.missionId) ?? 0,
    selectionReason: reasons(candidate, now).join("|") || "consolidation",
    candidateCount: eligible.length,
    targetDifficulty: candidate.targetDifficultyOverride ?? ratingToTargetDifficultyV1(candidate.domainRating ?? globalRating),
  }));
  return { slots, eligibleCount: eligible.length };
}
