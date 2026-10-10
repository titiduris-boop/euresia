import { knowledgeEquivalenceKeyV1_6, KNOWLEDGE_EQUIVALENCE_VERSION } from "./knowledge-equivalence-registry-v1-6.ts";
import { selectNextDiagnosticInteractionV0, type DiagnosticCandidate, type DiagnosticAnswerEvidence } from "./diagnostic-engine-v0.ts";

export type DiagnosticKnowledgeReferenceV1_6 = {
  interactionId: string;
  knowledgeNodeId: string;
  knowledgeNodeSlug?: string | null;
};
export type DistinctDiagnosticCandidateV1_6 = DiagnosticCandidate & DiagnosticKnowledgeReferenceV1_6;

// Beginner questions stay easy. A stable, non-cryptographic rank diversifies
// plans across users while preserving exact retries and concurrent starts.
export const INITIAL_ONBOARDING_MAX_DIFFICULTY_V1_7 = 2;
function onboardingRankV1_7(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Include all persisted reservations, including interrupted and skipped items.
 * No fallback may relax these exclusions. UUID-based references handle old slugs.
 */
export function excludeDiagnosticKnowledgeV1_6<T extends DiagnosticKnowledgeReferenceV1_6>(
  candidates: readonly T[], used: readonly DiagnosticKnowledgeReferenceV1_6[],
): T[] {
  const interactions = new Set(used.map(item => item.interactionId));
  const nodes = new Set(used.map(item => item.knowledgeNodeId));
  const groups = new Set(used.map(knowledgeEquivalenceKeyV1_6));
  return candidates.filter(candidate => !interactions.has(candidate.interactionId)
    && !nodes.has(candidate.knowledgeNodeId) && !groups.has(knowledgeEquivalenceKeyV1_6(candidate)));
}

/** Atomic plan preparation for the 10/30 stages: never return a partial
 * plan disguised as a full stage. This function does not persist or grade.
 * Answers and reservations are deliberately separate: a pending question is not
 * fabricated evidence of a correct/incorrect answer.
 */
export function planDistinctDiagnosticQuestionsV1_6({ candidates, used = [], answers = [], count, variedDifficulty = false, uncertainty = new Map<string, number>(), onboardingSeed }: {
  candidates: readonly DistinctDiagnosticCandidateV1_6[];
  used?: readonly DiagnosticKnowledgeReferenceV1_6[];
  answers?: readonly DiagnosticAnswerEvidence[];
  count: number;
  variedDifficulty?: boolean;
  uncertainty?: ReadonlyMap<string, number>;
  onboardingSeed?: string;
}) {
  if (!Number.isInteger(count) || count < 1 || count > 30) throw new Error("Invalid diagnostic plan size");
  const reserved = [...used, ...answers];
  const gentleOnboarding = typeof onboardingSeed === "string" && onboardingSeed.length > 0;
  let remaining = excludeDiagnosticKnowledgeV1_6(candidates, reserved);
  if (gentleOnboarding) {
    // Never silently fall back to advanced questions in a new initial run.
    remaining = remaining.filter(c => c.interactionDifficulty >= 1
      && c.interactionDifficulty <= INITIAL_ONBOARDING_MAX_DIFFICULTY_V1_7);
  }
  const available = new Set(remaining.map(knowledgeEquivalenceKeyV1_6)).size;
  if (available < count) return { status: "insufficient_content" as const, available, requested: count, questions: [] };
  const domainCounts = new Map<string, number>();
  // Coverage is local to this stage. Initial answers inform difficulty, but
  // cannot count as coverage of a domain in the new 30-question analysis.
  const questions: NonNullable<ReturnType<typeof selectNextDiagnosticInteractionV0>>[] = [];
  for (let i = 0; i < count; i++) {
    const domains = [...new Map(remaining.map(c => [c.domainId, c])).values()].sort((a, b) =>
      Number((domainCounts.get(a.domainId) ?? 0) > 0) - Number((domainCounts.get(b.domainId) ?? 0) > 0)
      || (domainCounts.get(a.domainId) ?? 0) / (1 + 2 * (uncertainty.get(a.domainId) ?? 0)) - (domainCounts.get(b.domainId) ?? 0) / (1 + 2 * (uncertainty.get(b.domainId) ?? 0))
      || (a.preferencePosition ?? Infinity) - (b.preferencePosition ?? Infinity)
      || (gentleOnboarding ? onboardingRankV1_7(`${onboardingSeed}|domain|${a.domainId}`)
        - onboardingRankV1_7(`${onboardingSeed}|domain|${b.domainId}`) : 0)
      || a.domainSortOrder - b.domainSortOrder || a.domainId.localeCompare(b.domainId));
    let selection = selectNextDiagnosticInteractionV0({
      candidates: remaining.filter(c => c.domainId === domains[0].domainId), answers: [...answers],
    });
    if (!selection) throw new Error("Distinct diagnostic plan invariant violated");
    if (gentleOnboarding) {
      const domainPool = remaining.filter(candidate => candidate.domainId === selection!.domainId);
      // Favor level 1 but regularly select level 2 to keep onboarding varied.
      const preferredLevel = onboardingRankV1_7(`${onboardingSeed}|difficulty|${i}|${selection.domainId}`) % 5 < 3 ? 1 : 2;
      const preferredPool = domainPool.filter(candidate => candidate.interactionDifficulty === preferredLevel);
      const choices = preferredPool.length ? preferredPool : domainPool;
      const chosen = [...choices].sort((a, b) =>
        onboardingRankV1_7(`${onboardingSeed}|question|${i}|${a.interactionId}`)
        - onboardingRankV1_7(`${onboardingSeed}|question|${i}|${b.interactionId}`)
        || a.interactionId.localeCompare(b.interactionId))[0];
      if (!chosen) throw new Error("Easy onboarding catalog insufficient");
      selection = { ...selection, interactionId: chosen.interactionId, knowledgeNodeId: chosen.knowledgeNodeId,
        targetDifficulty: chosen.interactionDifficulty,
        selectionReason: `${domainCounts.has(selection.domainId) ? "domain_balance" : "domain_coverage"}|gentle_onboarding|target_difficulty_${chosen.interactionDifficulty}|fresh_knowledge` };
    } else if (variedDifficulty && !answers.some(answer => answer.domainId === selection!.domainId)) {
      const target = [2, 3, 4][i % 3];
      const chosen = remaining.filter(c => c.domainId === selection!.domainId).sort((a, b) =>
        Math.abs(a.interactionDifficulty - target) - Math.abs(b.interactionDifficulty - target) || a.interactionId.localeCompare(b.interactionId))[0];
      selection = { ...selection, interactionId: chosen.interactionId, knowledgeNodeId: chosen.knowledgeNodeId,
        targetDifficulty: target, selectionReason: `domain_coverage|target_difficulty_${target}|fresh_knowledge` };
    }
    const candidate = remaining.find(c => c.interactionId === selection.interactionId)!;
    questions.push({ ...selection, selectionReason: `${selection.selectionReason}|${KNOWLEDGE_EQUIVALENCE_VERSION}` });
    reserved.push(candidate);
    domainCounts.set(selection.domainId, (domainCounts.get(selection.domainId) ?? 0) + 1);
    remaining = excludeDiagnosticKnowledgeV1_6(remaining, reserved);
  }
  return { status: "ready" as const, available, requested: count, questions };
}
