// ============================================================
// Eurésia — Session Planner V1
// ============================================================
//
// Pure deterministic planning engine.
//
// No Supabase.
// No side effects.
// No random calls.
//
// Input:
// - playable Mission candidates
// - current player knowledge state
// - Knowledge Rating
// - preferences
// - recent activity
//
// Output:
// - ordered Session slots
//
// Philosophy:
//
// consolidation -> protect knowledge already encountered
// progression   -> move the player forward at their level
// discovery     -> introduce genuinely new knowledge
// surprise      -> introduce unexpected but accessible knowledge
// ============================================================

export const SESSION_ENGINE_VERSION =
  "v1";

export type SessionIntentionV1 =
  | "consolidation"
  | "progression"
  | "discovery"
  | "surprise";

export type KnowledgeStateV1 =
  | "learning"
  | "fragile"
  | "mastered"
  | null;

export type MissionCandidateV1 = {
  missionId: string;
  missionSlug: string;

  knowledgeNodeId: string;
  domainId: string;

  baseDifficulty: number;
  importance: number;

  mastery: number | null;
  confidence: number | null;
  currentState: KnowledgeStateV1;

  nextReviewAt: string | null;
  lastSeenAt: string | null;

  successfulReviews: number;
  failedReviews: number;

  domainPreferencePosition:
    | 1
    | 2
    | 3
    | null;

  domainRating: number | null;
  /** Only populated for versioned V3 candidates. V1/V2 callers keep their policy. */
  targetDifficultyOverride?: 1|2|3|4|5;

  // Legacy fallback for callers without detailed history.
  completedRecently: boolean;
  lastCompletedAt?: string | null;
  /** Completions in the rolling seven-day window. */
  recentCompletionCount?: number;
  /** All completed editorial missions in this domain over seven days. */
  recentDomainCompletionCount?: number;
};

export type SessionPlannerContextV1 = {
  globalRating: number;

  /**
   * Number of previously completed Express sessions.
   *
   * Used only to deterministically rotate
   * discovery / surprise.
   */
  completedExpressSessionCount: number;

  /**
   * ISO timestamp supplied by caller.
   *
   * Keeping this outside the engine makes the
   * planner deterministic and easy to test.
   */
  now: string;

  maxSlots?: number;
};

export type PlannedSessionSlotV1 = {
  position: number;

  intention:
    SessionIntentionV1;

  missionId: string;
  missionSlug: string;

  knowledgeNodeId: string;
  domainId: string;

  priorityScore: number;

  selectionReason: string;

  candidateCount: number;

  targetDifficulty: number;
};

// ============================================================
// Constants
// ============================================================

const DIFFICULTY_RATING_ANCHORS = [
  {
    difficulty: 1,
    rating: 300,
  },
  {
    difficulty: 2,
    rating: 450,
  },
  {
    difficulty: 3,
    rating: 600,
  },
  {
    difficulty: 4,
    rating: 750,
  },
  {
    difficulty: 5,
    rating: 900,
  },
] as const;

const DEFAULT_MAX_SLOTS = 3;

// ============================================================
// Generic helpers
// ============================================================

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

function roundScore(
  value: number,
) {
  return (
    Math.round(
      value * 1000,
    ) / 1000
  );
}

function safeDateMs(
  value: string | null,
) {
  if (!value) {
    return null;
  }

  const timestamp =
    Date.parse(
      value,
    );

  if (
    Number.isNaN(
      timestamp,
    )
  ) {
    return null;
  }

  return timestamp;
}

function daysBetween(
  from: string,
  to: string,
) {
  const fromMs =
    Date.parse(
      from,
    );

  const toMs =
    Date.parse(
      to,
    );

  if (
    Number.isNaN(fromMs) ||
    Number.isNaN(toMs)
  ) {
    return 0;
  }

  return (
    (toMs - fromMs) /
    (1000 * 60 * 60 * 24)
  );
}

function isSeen(
  candidate:
    MissionCandidateV1,
) {
  return (
    candidate.mastery !== null ||
    candidate.confidence !== null ||
    candidate.lastSeenAt !== null ||
    candidate.lastCompletedAt != null ||
    (candidate.recentCompletionCount ?? 0) > 0
  );
}

function isUnseen(
  candidate:
    MissionCandidateV1,
) {
  return !isSeen(
    candidate,
  );
}

// ============================================================
// Rating -> difficulty
// ============================================================

export function ratingToTargetDifficultyV1(
  rating: number,
) {
  const normalizedRating =
    clamp(
      rating,
      0,
      1000,
    );

  let best:
    (typeof DIFFICULTY_RATING_ANCHORS)[number] =
      DIFFICULTY_RATING_ANCHORS[0];

  let bestDistance =
    Math.abs(
      normalizedRating -
        best.rating,
    );

  for (
    const anchor of
    DIFFICULTY_RATING_ANCHORS
  ) {
    const distance =
      Math.abs(
        normalizedRating -
          anchor.rating,
      );

    if (
      distance <
      bestDistance
    ) {
      best =
        anchor;

      bestDistance =
        distance;
    }
  }

  return best.difficulty;
}

function candidateTargetDifficulty({
  candidate,
  globalRating,
}: {
  candidate:
    MissionCandidateV1;

  globalRating:
    number;
}) {
  if(candidate.targetDifficultyOverride!==undefined)return {rating:candidate.domainRating??300,
    difficulty:candidate.targetDifficultyOverride,source:'domain' as const};
  const rating =
    candidate.domainRating ??
    globalRating;

  return {
    rating,

    difficulty:
      ratingToTargetDifficultyV1(
        rating,
      ),

    source:
      candidate.domainRating !==
      null
        ? "domain"
        : "global",
  } as const;
}

// ============================================================
// Candidate signals
// ============================================================

function difficultyFit(
  candidateDifficulty: number,
  targetDifficulty: number,
) {
  const distance =
    Math.abs(
      candidateDifficulty -
        targetDifficulty,
    );

  return clamp(
    1 -
      distance / 4,
    0,
    1,
  );
}

function normalizedImportance(
  importance: number,
) {
  return clamp(
    (importance - 1) /
      4,
    0,
    1,
  );
}

function masteryGap(
  candidate:
    MissionCandidateV1,
) {
  if (
    candidate.mastery ===
    null
  ) {
    return 1;
  }

  return clamp(
    1 -
      candidate.mastery,
    0,
    1,
  );
}

function confidenceGap(
  candidate:
    MissionCandidateV1,
) {
  if (
    candidate.confidence ===
    null
  ) {
    return 1;
  }

  return clamp(
    1 -
      candidate.confidence,
    0,
    1,
  );
}

function reviewErrorPressure(
  candidate:
    MissionCandidateV1,
) {
  const successfulReviews =
    Math.max(
      0,
      candidate
        .successfulReviews,
    );

  const failedReviews =
    Math.max(
      0,
      candidate
        .failedReviews,
    );

  const total =
    successfulReviews +
    failedReviews;

  if (
    total === 0 ||
    failedReviews === 0
  ) {
    return 0;
  }

  // Two complementary signals:
  //
  // 1. Failure ratio
  //    1 failure / 1 review = high ratio
  //
  // 2. Failure volume
  //    repeated failures create more urgency
  //
  // Therefore:
  //
  // 1/1 failure < 6/6 failures
  //
  // while keeping the signal bounded.

  const failureRatio =
    clamp(
      failedReviews /
        total,
      0,
      1,
    );

  const failureVolume =
    clamp(
      failedReviews /
        4,
      0,
      1,
    );

  return clamp(
    failureRatio *
      0.7 +
      failureVolume *
        0.3,
    0,
    1,
  );
}

function preferenceBonus(
  candidate:
    MissionCandidateV1,
) {
  switch (
    candidate
      .domainPreferencePosition
  ) {
    case 1:
      return 1;

    case 2:
      return 0.7;

    case 3:
      return 0.4;

    default:
      return 0;
  }
}

function weakDomainBonus(
  candidate:
    MissionCandidateV1,
  globalRating: number,
) {
  if (
    candidate.domainRating ===
    null
  ) {
    return 0;
  }

  return clamp(
    (
      globalRating -
      candidate.domainRating
    ) / 300,
    0,
    1,
  );
}

function recencyPenalty(
  candidate:
    MissionCandidateV1,
  now: string,
) {
  const completed = safeDateMs(candidate.lastCompletedAt ?? null);
  const seen = safeDateMs(candidate.lastSeenAt);
  const lastActivityMs = completed === null ? seen : seen === null ? completed : Math.max(completed, seen);
  // Detailed completion history supersedes the old seven-day boolean.
  const legacyRecent = candidate.lastCompletedAt === undefined && candidate.completedRecently;
  let penalty = 0;
  if (legacyRecent) {
    penalty = 1;
  } else if (lastActivityMs !== null) {
    const days = daysBetween(new Date(lastActivityMs).toISOString(), now);
    penalty = days < 1 ? 1 : days < 3 ? 0.65 : days < 7 ? 0.3 : 0;
  }

  // Only an actually due review (not tomorrow's preview) softens repetition.
  return penalty * dueRepetitionMultiplier(candidate, now);
}

function dueRepetitionMultiplier(candidate: MissionCandidateV1, now: string) {
  const due = safeDateMs(candidate.nextReviewAt);
  const current = safeDateMs(now);
  return due !== null && current !== null && due <= current ? 0.25 : 1;
}

function boundedHistoryCount(value: number | undefined) {
  return Number.isFinite(value) ? clamp(value ?? 0, 0, 4) : 0;
}

function recentHistoryPenalty(candidate: MissionCandidateV1, now: string) {
  const extraCompletions = Math.max(0, boundedHistoryCount(candidate.recentCompletionCount) - 1);
  return extraCompletions * 0.3 * dueRepetitionMultiplier(candidate, now)
    + boundedHistoryCount(candidate.recentDomainCompletionCount) / 4 * 0.35;
}

function dueSignal(
  candidate:
    MissionCandidateV1,
  now: string,
) {
  const nextReviewMs =
    safeDateMs(
      candidate.nextReviewAt,
    );

  const nowMs =
    safeDateMs(
      now,
    );

  if (
    nextReviewMs === null ||
    nowMs === null
  ) {
    return 0;
  }

  if (
    nextReviewMs <=
    nowMs
  ) {
    const overdueDays =
      Math.max(
        0,
        (
          nowMs -
          nextReviewMs
        ) /
          (
            1000 *
            60 *
            60 *
            24
          ),
      );

    return clamp(
      0.7 +
        overdueDays / 10,
      0.7,
      1,
    );
  }

  const daysUntil =
    (
      nextReviewMs -
      nowMs
    ) /
    (
      1000 *
      60 *
      60 *
      24
    );

  if (
    daysUntil <= 1
  ) {
    return 0.35;
  }

  return 0;
}

function domainVarietyPenalty(
  candidate:
    MissionCandidateV1,
  selectedDomainIds:
    Set<string>,
) {
  return selectedDomainIds.has(
    candidate.domainId,
  )
    ? 1
    : 0;
}

// ============================================================
// Deterministic tie breaker
// ============================================================

function deterministicTieBreaker(
  value: string,
) {
  let hash =
    2166136261;

  for (
    let index = 0;
    index < value.length;
    index += 1
  ) {
    hash ^=
      value.charCodeAt(
        index,
      );

    hash =
      Math.imul(
        hash,
        16777619,
      );
  }

  return (
    (hash >>> 0) /
    4294967295
  );
}

// ============================================================
// Eligibility
// ============================================================

export function isEligibleForConsolidationV1(
  candidate:
    MissionCandidateV1,
  now: string,
) {
  if (
    !isSeen(
      candidate,
    )
  ) {
    return false;
  }

  const mastery =
    candidate.mastery ?? 0;

  const confidence =
    candidate.confidence ?? 0;

  return (
    dueSignal(
      candidate,
      now,
    ) > 0 ||
    candidate.currentState ===
      "fragile" ||
    candidate.currentState ===
      "learning" ||
    mastery < 0.75 ||
    confidence < 0.65
  );
}

function isEligibleForProgression(
  candidate:
    MissionCandidateV1,
) {
  if (
    isUnseen(
      candidate,
    )
  ) {
    return true;
  }

  const mastery =
    candidate.mastery ?? 0;

  return (
    candidate.currentState !==
      "mastered" ||
    mastery < 0.85
  );
}

function isEligibleForDiscovery(
  candidate:
    MissionCandidateV1,
) {
  return isUnseen(
    candidate,
  );
}

function isEligibleForSurprise(
  candidate:
    MissionCandidateV1,
) {
  return isUnseen(
    candidate,
  );
}

// ============================================================
// Scores
// ============================================================

export function scoreConsolidationV1({
  candidate,
  now,
  globalRating,
  selectedDomainIds,
}: {
  candidate:
    MissionCandidateV1;

  now: string;

  globalRating: number;

  selectedDomainIds:
    Set<string>;
}) {
  const score =
    dueSignal(
      candidate,
      now,
    ) *
      4 +

    confidenceGap(
      candidate,
    ) *
      1.6 +

    masteryGap(
      candidate,
    ) *
      1.4 +

    reviewErrorPressure(
      candidate,
    ) *
      1.2 +

    normalizedImportance(
      candidate.importance,
    ) *
      0.8 +

    weakDomainBonus(
      candidate,
      globalRating,
    ) *
      0.5 -

    recencyPenalty(
      candidate,
      now,
    ) *
      2.5 -

    domainVarietyPenalty(
      candidate,
      selectedDomainIds,
    ) *
      1.25;

  return score;
}

function scoreProgression({
  candidate,
  globalRating,
  now,
  selectedDomainIds,
}: {
  candidate:
    MissionCandidateV1;

  globalRating:
    number;

  now:
    string;

  selectedDomainIds:
    Set<string>;
}) {
  const target =
    candidateTargetDifficulty({
      candidate,
      globalRating,
    });

  const unseenBonus =
    isUnseen(
      candidate,
    )
      ? 0.8
      : 0;

  const score =
    difficultyFit(
      candidate.baseDifficulty,
      target.difficulty,
    ) *
      3 +

    preferenceBonus(
      candidate,
    ) *
      1.2 +

    weakDomainBonus(
      candidate,
      globalRating,
    ) *
      0.8 +

    normalizedImportance(
      candidate.importance,
    ) *
      0.8 +

    masteryGap(
      candidate,
    ) *
      0.5 +

    unseenBonus -

    recencyPenalty(
      candidate,
      now,
    ) *
      2 -

    domainVarietyPenalty(
      candidate,
      selectedDomainIds,
    ) *
      1.4;

  return {
    score,

    targetDifficulty:
      target.difficulty,
  };
}

function scoreDiscovery({
  candidate,
  globalRating,
  selectedDomainIds,
}: {
  candidate:
    MissionCandidateV1;

  globalRating:
    number;

  selectedDomainIds:
    Set<string>;
}) {
  const target =
    candidateTargetDifficulty({
      candidate,
      globalRating,
    });

  const score =
    difficultyFit(
      candidate.baseDifficulty,
      target.difficulty,
    ) *
      2.5 +

    preferenceBonus(
      candidate,
    ) *
      0.8 +

    weakDomainBonus(
      candidate,
      globalRating,
    ) *
      0.5 +

    normalizedImportance(
      candidate.importance,
    ) *
      0.9 -

    domainVarietyPenalty(
      candidate,
      selectedDomainIds,
    ) *
      1.6;

  return {
    score,

    targetDifficulty:
      target.difficulty,
  };
}

function scoreSurprise({
  candidate,
  globalRating,
  selectedDomainIds,
}: {
  candidate:
    MissionCandidateV1;

  globalRating:
    number;

  selectedDomainIds:
    Set<string>;
}) {
  const target =
    candidateTargetDifficulty({
      candidate,
      globalRating,
    });

  const notPreferredBonus =
    candidate
      .domainPreferencePosition ===
    null
      ? 0.7
      : 0;

  const score =
    difficultyFit(
      candidate.baseDifficulty,
      target.difficulty,
    ) *
      2 +

    normalizedImportance(
      candidate.importance,
    ) *
      0.5 +

    notPreferredBonus +

    deterministicTieBreaker(
      candidate.missionId,
    ) *
      0.35 -

    domainVarietyPenalty(
      candidate,
      selectedDomainIds,
    ) *
      1.8;

  return {
    score,

    targetDifficulty:
      target.difficulty,
  };
}

// ============================================================
// Ranking
// ============================================================

function rankCandidates({
  candidates,
  intention,
  context,
  selectedDomainIds,
}: {
  candidates:
    MissionCandidateV1[];

  intention:
    SessionIntentionV1;

  context:
    SessionPlannerContextV1;

  selectedDomainIds:
    Set<string>;
}) {
  const eligible =
    candidates.filter(
      (candidate) => {
        switch (
          intention
        ) {
          case "consolidation":
            return isEligibleForConsolidationV1(
              candidate,
              context.now,
            );

          case "progression":
            return isEligibleForProgression(
              candidate,
            );

          case "discovery":
            return isEligibleForDiscovery(
              candidate,
            );

          case "surprise":
            return isEligibleForSurprise(
              candidate,
            );
        }
      },
    );

  const ranked =
    eligible
      .map(
        (candidate) => {
          let score = 0;

          let candidateTargetDifficultyValue =
            ratingToTargetDifficultyV1(
              context.globalRating,
            );

          switch (
            intention
          ) {
            case "consolidation": {
              score =
                scoreConsolidationV1({
                  candidate,

                  now:
                    context.now,

                  globalRating:
                    context.globalRating,

                  selectedDomainIds,
                });

              candidateTargetDifficultyValue =
                candidateTargetDifficulty({
                  candidate,

                  globalRating:
                    context.globalRating,
                }).difficulty;

              break;
            }

            case "progression": {
              const progression =
                scoreProgression({
                  candidate,

                  now:
                    context.now,

                  globalRating:
                    context.globalRating,

                  selectedDomainIds,
                });

              score =
                progression.score;

              candidateTargetDifficultyValue =
                progression
                  .targetDifficulty;

              break;
            }

            case "discovery": {
              const discovery =
                scoreDiscovery({
                  candidate,

                  globalRating:
                    context.globalRating,

                  selectedDomainIds,
                });

              score =
                discovery.score;

              candidateTargetDifficultyValue =
                discovery
                  .targetDifficulty;

              break;
            }

            case "surprise": {
              const surprise =
                scoreSurprise({
                  candidate,

                  globalRating:
                    context.globalRating,

                  selectedDomainIds,
                });

              score =
                surprise.score;

              candidateTargetDifficultyValue =
                surprise
                  .targetDifficulty;

              break;
            }
          }

          score -= recentHistoryPenalty(candidate, context.now);

          return {
            candidate,

            score:
              roundScore(
                score,
              ),

            targetDifficulty:
              candidateTargetDifficultyValue,
          };
        },
      )
      .sort(
        (left, right) => {
          if (
            right.score !==
            left.score
          ) {
            return (
              right.score -
              left.score
            );
          }

          return left
            .candidate
            .missionId
            .localeCompare(
              right
                .candidate
                .missionId,
            );
        },
      );

  return {
    ranked,

    candidateCount:
      eligible.length,
  };
}

// ============================================================
// Intention rotation
// ============================================================

function thirdSlotIntention(
  completedExpressSessionCount:
    number,
): SessionIntentionV1 {
  /**
   * Approximate long-term split:
   *
   * discovery : surprise ~= 2 : 1
   *
   * This keeps surprise genuinely occasional.
   */
  return (
    completedExpressSessionCount %
      3 ===
    2
  )
    ? "surprise"
    : "discovery";
}

function desiredIntentions({
  completedExpressSessionCount,
  maxSlots,
}: {
  completedExpressSessionCount:
    number;

  maxSlots: number;
}) {
  const sequence:
    SessionIntentionV1[] = [
      "consolidation",
      "progression",
      thirdSlotIntention(
        completedExpressSessionCount,
      ),
    ];

  return sequence.slice(
    0,
    maxSlots,
  );
}

// ============================================================
// Fallback strategy
// ============================================================

function fallbackIntentions(
  requested:
    SessionIntentionV1,
) {
  const map: Record<
    SessionIntentionV1,
    SessionIntentionV1[]
  > = {
    consolidation: [
      "consolidation",
      "progression",
      "discovery",
      "surprise",
    ],

    progression: [
      "progression",
      "consolidation",
      "discovery",
      "surprise",
    ],

    discovery: [
      "discovery",
      "progression",
      "surprise",
      "consolidation",
    ],

    surprise: [
      "surprise",
      "discovery",
      "progression",
      "consolidation",
    ],
  };

  return map[
    requested
  ];
}

// ============================================================
// Selection reason
// ============================================================

function buildSelectionReason({
  requestedIntention,
  actualIntention,
  candidate,
  targetDifficulty,
  now,
}: {
  requestedIntention:
    SessionIntentionV1;

  actualIntention:
    SessionIntentionV1;

  candidate:
    MissionCandidateV1;

  targetDifficulty: number;

  now: string;
}) {
  const reasons:
    string[] = [
      `intent:${actualIntention}`,
      `difficulty:${candidate.baseDifficulty}/${targetDifficulty}`,
    ];

  if (
    requestedIntention !==
    actualIntention
  ) {
    reasons.push(
      `fallback:${requestedIntention}->${actualIntention}`,
    );
  }

  if (
    dueSignal(
      candidate,
      now,
    ) > 0
  ) {
    reasons.push(
      "review_due",
    );
  }

  if (
    isUnseen(
      candidate,
    )
  ) {
    reasons.push(
      "unseen",
    );
  }

  if (
    candidate.currentState ===
    "fragile"
  ) {
    reasons.push(
      "fragile",
    );
  }

  if (
    candidate
      .domainPreferencePosition !==
    null
  ) {
    reasons.push(
      `favorite_domain:${candidate.domainPreferencePosition}`,
    );
  }

  if (
    recencyPenalty(candidate, now) > 0
  ) {
    reasons.push(
      "recent_penalty",
    );
  }

  return reasons.join(
    "|",
  );
}

// ============================================================
// Main planner
// ============================================================

export function planExpressSessionV1({
  candidates,
  context,
}: {
  candidates:
    MissionCandidateV1[];

  context:
    SessionPlannerContextV1;
}) {
  const maxSlots =
    clamp(
      context.maxSlots ??
        DEFAULT_MAX_SLOTS,
      1,
      DEFAULT_MAX_SLOTS,
    );

  // Global difficulty remains useful as the Session-level
  // reference value and as fallback when a Domain KR
  // is unavailable.
  const targetDifficulty =
    ratingToTargetDifficultyV1(
      context.globalRating,
    );

  const requestedIntentions =
    desiredIntentions({
      completedExpressSessionCount:
        context
          .completedExpressSessionCount,

      maxSlots,
    });

  const selectedMissionIds =
    new Set<string>();

  const selectedNodeIds =
    new Set<string>();

  const selectedDomainIds =
    new Set<string>();

  const slots:
    PlannedSessionSlotV1[] =
    [];

  for (
    const requestedIntention of
    requestedIntentions
  ) {
    let selected:
      MissionCandidateV1 |
      null = null;

    let selectedScore = 0;

    let selectedTargetDifficulty =
      targetDifficulty;

    let actualIntention:
      SessionIntentionV1 =
      requestedIntention;

    let candidateCount = 0;

    const available =
      candidates.filter(
        (candidate) =>
          !selectedMissionIds.has(
            candidate.missionId,
          ) &&
          !selectedNodeIds.has(
            candidate
              .knowledgeNodeId,
          ),
      );

    for (
      const intention of
      fallbackIntentions(
        requestedIntention,
      )
    ) {
      const {
        ranked,

        candidateCount:
          eligibleCount,
      } =
        rankCandidates({
          candidates:
            available,

          intention,

          context,

          selectedDomainIds,
        });

      if (
        ranked.length ===
        0
      ) {
        continue;
      }

      selected =
        ranked[0]
          .candidate;

      selectedScore =
        ranked[0].score;

      selectedTargetDifficulty =
        ranked[0]
          .targetDifficulty;

      actualIntention =
        intention;

      candidateCount =
        eligibleCount;

      break;
    }

    if (!selected) {
      continue;
    }

    selectedMissionIds.add(
      selected.missionId,
    );

    selectedNodeIds.add(
      selected
        .knowledgeNodeId,
    );

    selectedDomainIds.add(
      selected.domainId,
    );

    slots.push({
      position:
        slots.length + 1,

      intention:
        actualIntention,

      missionId:
        selected.missionId,

      missionSlug:
        selected.missionSlug,

      knowledgeNodeId:
        selected
          .knowledgeNodeId,

      domainId:
        selected.domainId,

      priorityScore:
        selectedScore,

      selectionReason:
        buildSelectionReason({
          requestedIntention,

          actualIntention,

          candidate:
            selected,

          targetDifficulty:
            selectedTargetDifficulty,

          now:
            context.now,
        }),

      candidateCount,

      targetDifficulty:
        selectedTargetDifficulty,
    });
  }

  return {
    engineVersion:
      SESSION_ENGINE_VERSION,

    // Session-level reference difficulty.
    // Individual slots may now use their Domain KR.
    targetDifficulty,

    requestedSlotCount:
      requestedIntentions.length,

    selectedSlotCount:
      slots.length,

    slots,
  };
}
