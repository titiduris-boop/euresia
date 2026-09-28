// =========================================================
// Culture Point G — Diagnostic Engine V0
// =========================================================
//
// Goals:
//
// - 15–20 questions
// - default target: 18
// - cover all 7 Domains
// - start around medium difficulty
// - adapt difficulty gradually
// - never repeat the same Interaction
// - strongly prefer different Knowledge Nodes
// - deterministic / heuristic
//
// No LLM decides pedagogy in real time.
// =========================================================

export const DIAGNOSTIC_ENGINE_VERSION =
  "v0";

export const DEFAULT_DIAGNOSTIC_QUESTION_COUNT =
  18;

export type DiagnosticCandidate = {
  interactionId: string;
  knowledgeNodeId: string;
  domainId: string;

  interactionDifficulty: number;

  domainSortOrder: number;

  preferencePosition:
    number | null;
};

export type DiagnosticAnswerEvidence = {
  interactionId: string;
  knowledgeNodeId: string;
  domainId: string;

  interactionDifficulty: number;

  isCorrect: boolean;
};

export type DiagnosticSelection = {
  interactionId: string;
  knowledgeNodeId: string;
  domainId: string;

  targetDifficulty: number;

  selectionReason: string;

  candidateCount: number;
};

// ---------------------------------------------------------
// Helpers
// ---------------------------------------------------------

function clamp(
  value: number,
  min: number,
  max: number,
) {
  return Math.min(
    max,
    Math.max(
      min,
      value,
    ),
  );
}

function average(
  values: number[],
) {
  if (
    values.length === 0
  ) {
    return 0;
  }

  return (
    values.reduce(
      (
        total,
        value,
      ) =>
        total + value,
      0,
    ) / values.length
  );
}

// =========================================================
// Domain evidence
// =========================================================

function getDomainAnswers(
  domainId: string,
  answers:
    DiagnosticAnswerEvidence[],
) {
  return answers.filter(
    (answer) =>
      answer.domainId ===
      domainId,
  );
}

// =========================================================
// Adaptive target difficulty
// =========================================================
//
// Initial target = 3.
//
// Correct evidence pushes difficulty upward.
// Wrong evidence pushes difficulty downward.
//
// Difficulty moves gradually.
//
// Examples:
//
// no answer       -> 3.0
// 1 correct       -> 3.5
// 1 wrong         -> 2.5
// 2 correct       -> 4.0
//
// The average difficulty already observed also matters,
// preventing brutal jumps.
// =========================================================

export function getDiagnosticTargetDifficulty({
  domainId,
  answers,
}: {
  domainId: string;

  answers:
    DiagnosticAnswerEvidence[];
}) {
  const domainAnswers =
    getDomainAnswers(
      domainId,
      answers,
    );

  if (
    domainAnswers.length ===
    0
  ) {
    return 3;
  }

  const correctCount =
    domainAnswers.filter(
      (answer) =>
        answer.isCorrect,
    ).length;

  const wrongCount =
    domainAnswers.length -
    correctCount;

  const performanceAdjustment =
    (
      correctCount -
      wrongCount
    ) * 0.5;

  const observedDifficulty =
    average(
      domainAnswers.map(
        (answer) =>
          answer.interactionDifficulty,
      ),
    );

  const performanceTarget =
    3 +
    performanceAdjustment;

  // Blend baseline progression
  // with actual difficulty already seen.

  const target =
    performanceTarget *
      0.7 +
    observedDifficulty *
      0.3;

  return clamp(
    Math.round(
      target * 2,
    ) / 2,
    1,
    5,
  );
}

// =========================================================
// Domain priority
// =========================================================
//
// Phase 1:
// make sure every Domain gets evidence.
//
// Phase 2:
// distribute remaining questions toward Domains
// with the least evidence.
//
// Favorite Domains are only a tie-breaker.
// They do NOT receive a higher Rating because
// the user likes them.
// =========================================================

function getDomainPriority({
  domainId,
  answers,
  preferencePosition,
  domainSortOrder,
}: {
  domainId: string;

  answers:
    DiagnosticAnswerEvidence[];

  preferencePosition:
    number | null;

  domainSortOrder: number;
}) {
  const evidenceCount =
    getDomainAnswers(
      domainId,
      answers,
    ).length;

  const preferenceBonus =
    preferencePosition ===
    null
      ? 0
      : Math.max(
          0,
          4 -
            preferencePosition,
        );

  return {
    evidenceCount,

    preferenceBonus,

    domainSortOrder,
  };
}

// =========================================================
// Select next question
// =========================================================

export function selectNextDiagnosticInteractionV0({
  candidates,
  answers,
}: {
  candidates:
    DiagnosticCandidate[];

  answers:
    DiagnosticAnswerEvidence[];
}): DiagnosticSelection | null {
  if (
    candidates.length === 0
  ) {
    return null;
  }

  const usedInteractionIds =
    new Set(
      answers.map(
        (answer) =>
          answer.interactionId,
      ),
    );

  const usedKnowledgeNodeIds =
    new Set(
      answers.map(
        (answer) =>
          answer.knowledgeNodeId,
      ),
    );

  // -------------------------------------------------------
  // Remove already used Interactions
  // -------------------------------------------------------

  const unusedCandidates =
    candidates.filter(
      (candidate) =>
        !usedInteractionIds.has(
          candidate.interactionId,
        ),
    );

  if (
    unusedCandidates.length ===
    0
  ) {
    return null;
  }

  // -------------------------------------------------------
  // Strongly prefer a new Knowledge Node.
  //
  // Reusing another interaction for the same Knowledge Node
  // is allowed only if content is insufficient.
  // -------------------------------------------------------

  const freshKnowledgeCandidates =
    unusedCandidates.filter(
      (candidate) =>
        !usedKnowledgeNodeIds.has(
          candidate.knowledgeNodeId,
        ),
    );

  const candidatePool =
    freshKnowledgeCandidates.length >
    0
      ? freshKnowledgeCandidates
      : unusedCandidates;

  // -------------------------------------------------------
  // Determine available Domains
  // -------------------------------------------------------

  const domains =
    new Map<
      string,
      {
        domainId: string;
        preferencePosition:
          number | null;
        domainSortOrder: number;
      }
    >();

  for (
    const candidate of candidatePool
  ) {
    if (
      !domains.has(
        candidate.domainId,
      )
    ) {
      domains.set(
        candidate.domainId,
        {
          domainId:
            candidate.domainId,

          preferencePosition:
            candidate.preferencePosition,

          domainSortOrder:
            candidate.domainSortOrder,
        },
      );
    }
  }

  // -------------------------------------------------------
  // Rank Domains
  // -------------------------------------------------------

  const rankedDomains =
    Array.from(
      domains.values(),
    ).sort(
      (
        a,
        b,
      ) => {
        const aPriority =
          getDomainPriority({
            domainId:
              a.domainId,

            answers,

            preferencePosition:
              a.preferencePosition,

            domainSortOrder:
              a.domainSortOrder,
          });

        const bPriority =
          getDomainPriority({
            domainId:
              b.domainId,

            answers,

            preferencePosition:
              b.preferencePosition,

            domainSortOrder:
              b.domainSortOrder,
          });

        // 1. Least evidence first

        if (
          aPriority.evidenceCount !==
          bPriority.evidenceCount
        ) {
          return (
            aPriority.evidenceCount -
            bPriority.evidenceCount
          );
        }

        // 2. Favorite Domains first on ties

        if (
          aPriority.preferenceBonus !==
          bPriority.preferenceBonus
        ) {
          return (
            bPriority.preferenceBonus -
            aPriority.preferenceBonus
          );
        }

        // 3. Product Domain order

        return (
          aPriority.domainSortOrder -
          bPriority.domainSortOrder
        );
      },
    );

  const selectedDomain =
    rankedDomains[0];

  if (!selectedDomain) {
    return null;
  }

  // -------------------------------------------------------
  // Adaptive difficulty inside selected Domain
  // -------------------------------------------------------

  const targetDifficulty =
    getDiagnosticTargetDifficulty({
      domainId:
        selectedDomain.domainId,

      answers,
    });

  const domainCandidates =
    candidatePool.filter(
      (candidate) =>
        candidate.domainId ===
        selectedDomain.domainId,
    );

  // Closest difficulty first.
  //
  // Stable deterministic tie-break:
  // interactionId.

  domainCandidates.sort(
    (
      a,
      b,
    ) => {
      const aDistance =
        Math.abs(
          a.interactionDifficulty -
            targetDifficulty,
        );

      const bDistance =
        Math.abs(
          b.interactionDifficulty -
            targetDifficulty,
        );

      if (
        aDistance !==
        bDistance
      ) {
        return (
          aDistance -
          bDistance
        );
      }

      return a.interactionId.localeCompare(
        b.interactionId,
      );
    },
  );

  const selected =
    domainCandidates[0];

  if (!selected) {
    return null;
  }

  const previousDomainEvidence =
    getDomainAnswers(
      selected.domainId,
      answers,
    ).length;

  const reusedKnowledge =
    usedKnowledgeNodeIds.has(
      selected.knowledgeNodeId,
    );

  const selectionReason = [
    previousDomainEvidence ===
    0
      ? "domain_coverage"
      : "domain_balance",

    `target_difficulty_${targetDifficulty}`,

    selected.preferencePosition !==
    null
      ? `favorite_domain_${selected.preferencePosition}`
      : null,

    reusedKnowledge
      ? "reused_knowledge_due_to_content_limit"
      : "fresh_knowledge",
  ]
    .filter(
      Boolean,
    )
    .join("|");

  return {
    interactionId:
      selected.interactionId,

    knowledgeNodeId:
      selected.knowledgeNodeId,

    domainId:
      selected.domainId,

    targetDifficulty,

    selectionReason,

    candidateCount:
      domainCandidates.length,
  };
}