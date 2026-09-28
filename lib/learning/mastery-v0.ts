export type InteractionType = "qcm" | "true_false" | "short_answer";

export type LearningAttemptV0 = {
  interactionId: string;
  interactionType: InteractionType;
  interactionDifficulty: number;
  isCorrect: boolean;
  hintUsed: boolean;
  attemptNumber: number;
  createdAt: string;
};

export type KnowledgeStateV0 = {
  mastery: number;
  confidence: number;
  currentState: "learning" | "fragile" | "mastered";

  firstSeenAt: string;
  lastSeenAt: string;
  lastSuccessAt: string | null;

  successfulReviews: number;
  failedReviews: number;

  nextReviewAt: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;

const FORMAT_WEIGHT: Record<InteractionType, number> = {
  qcm: 0.75,
  true_false: 0.55,
  short_answer: 1,
};

const REVIEW_INTERVALS_DAYS = [1, 3, 7, 14, 30, 60];

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function round4(value: number) {
  return Math.round(value * 10_000) / 10_000;
}

function confidenceHalfLifeDays(successfulReviews: number) {
  if (successfulReviews <= 0) return 7;
  if (successfulReviews === 1) return 14;
  if (successfulReviews === 2) return 30;
  if (successfulReviews === 3) return 60;

  return 120;
}

export function getEffectiveConfidence(
  confidence: number,
  lastSeenAt: string,
  successfulReviews: number,
  now = new Date(),
) {
  const lastSeen = new Date(lastSeenAt);

  const elapsedDays = Math.max(
    0,
    (now.getTime() - lastSeen.getTime()) / DAY_MS,
  );

  const halfLife = confidenceHalfLifeDays(successfulReviews);

  return clamp(confidence * Math.pow(0.5, elapsedDays / halfLife));
}

function getRepeatMultiplier(
  previousInteractionDate: Date | undefined,
  currentDate: Date,
) {
  if (!previousInteractionDate) {
    return 1;
  }

  const elapsedHours =
    (currentDate.getTime() - previousInteractionDate.getTime()) /
    (60 * 60 * 1000);

  // Same exact interaction repeated very recently:
  // very little additional evidence.
  if (elapsedHours < 24) {
    return 0.4;
  }

  // Same formulation seen before, but not recently.
  return 0.7;
}

function getCorrectDifficultyMultiplier(difficulty: number) {
  // Difficulty 1 => 0.85
  // Difficulty 3 => 1.00
  // Difficulty 5 => 1.15
  return 0.85 + 0.075 * (difficulty - 1);
}

function getIncorrectDifficultyMultiplier(difficulty: number) {
  // Being wrong on easy content is more informative
  // than being wrong on expert content.
  //
  // Difficulty 1 => 1.15
  // Difficulty 3 => 1.00
  // Difficulty 5 => 0.85
  return 1.15 - 0.075 * (difficulty - 1);
}

function determineState(
  mastery: number,
  confidence: number,
  successfulReviews: number,
  latestAttemptWasCorrect: boolean,
): KnowledgeStateV0["currentState"] {
  if (
    latestAttemptWasCorrect &&
    mastery >= 0.75 &&
    confidence >= 0.65 &&
    successfulReviews >= 3
  ) {
    return "mastered";
  }

  if (mastery >= 0.55) {
    return "fragile";
  }

  return "learning";
}

function calculateNextReview(
  attempt: LearningAttemptV0,
  successfulReviews: number,
) {
  // Wrong answer, hint, or multiple attempts:
  // review again soon.
  if (
    !attempt.isCorrect ||
    attempt.hintUsed ||
    attempt.attemptNumber > 1
  ) {
    return new Date(
      new Date(attempt.createdAt).getTime() + DAY_MS,
    ).toISOString();
  }

  const index = Math.min(
    Math.max(successfulReviews - 1, 0),
    REVIEW_INTERVALS_DAYS.length - 1,
  );

  const intervalDays = REVIEW_INTERVALS_DAYS[index];

  return new Date(
    new Date(attempt.createdAt).getTime() +
      intervalDays * DAY_MS,
  ).toISOString();
}

export function rebuildKnowledgeStateV0(
  inputAttempts: LearningAttemptV0[],
): KnowledgeStateV0 | null {
  if (inputAttempts.length === 0) {
    return null;
  }

  const attempts = [...inputAttempts].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() -
      new Date(b.createdAt).getTime(),
  );

  let mastery = 0;
  let confidence = 0;

  let successfulReviews = 0;
  let failedReviews = 0;

  let lastSeenAt: string | null = null;
  let lastSuccessAt: string | null = null;

  let lastCreditedSuccessAt: Date | null = null;

  const lastInteractionDates = new Map<string, Date>();

  let nextReviewAt = attempts[0].createdAt;

  for (const attempt of attempts) {
    const attemptDate = new Date(attempt.createdAt);

    // Confidence decays between observations.
    if (lastSeenAt) {
      confidence = getEffectiveConfidence(
        confidence,
        lastSeenAt,
        successfulReviews,
        attemptDate,
      );
    }

    const previousInteractionDate = lastInteractionDates.get(
      attempt.interactionId,
    );

    const repeatMultiplier = getRepeatMultiplier(
      previousInteractionDate,
      attemptDate,
    );

    const formatWeight =
      FORMAT_WEIGHT[attempt.interactionType] ?? 0.5;

    if (attempt.isCorrect) {
      const hintMultiplier = attempt.hintUsed ? 0.55 : 1;

      const attemptMultiplier =
        attempt.attemptNumber <= 1
          ? 1
          : attempt.attemptNumber === 2
            ? 0.65
            : 0.45;

      const difficultyMultiplier =
        getCorrectDifficultyMultiplier(
          attempt.interactionDifficulty,
        );

      const evidenceStrength = clamp(
        formatWeight *
          hintMultiplier *
          attemptMultiplier *
          repeatMultiplier *
          difficultyMultiplier,
        0,
        1.15,
      );

      // Correct evidence moves mastery toward 1.
      mastery =
        mastery +
        (1 - mastery) * (0.38 * evidenceStrength);

      // Confidence represents certainty in our estimate.
      confidence =
        confidence +
        (1 - confidence) *
          (0.24 * evidenceStrength);

      lastSuccessAt = attempt.createdAt;

      // A review only counts toward spaced repetition
      // when it is independent and sufficiently separated
      // from the previous credited review.
      const hoursSinceLastCreditedSuccess =
        lastCreditedSuccessAt === null
          ? Infinity
          : (attemptDate.getTime() -
              lastCreditedSuccessAt.getTime()) /
            (60 * 60 * 1000);

      const qualifiesAsReview =
        !attempt.hintUsed &&
        attempt.attemptNumber === 1 &&
        repeatMultiplier >= 0.7 &&
        hoursSinceLastCreditedSuccess >= 12;

      if (qualifiesAsReview) {
        successfulReviews += 1;
        lastCreditedSuccessAt = attemptDate;
      }
    } else {
      const difficultyMultiplier =
        getIncorrectDifficultyMultiplier(
          attempt.interactionDifficulty,
        );

      const evidenceStrength = clamp(
        formatWeight *
          repeatMultiplier *
          difficultyMultiplier,
        0,
        1.15,
      );

      // Incorrect evidence moves mastery downward.
      mastery =
        mastery * (1 - 0.2 * evidenceStrength);

      // A wrong answer is still useful evidence:
      // it increases certainty that mastery is currently low.
      confidence =
        confidence +
        (1 - confidence) *
          (0.24 * formatWeight * repeatMultiplier);

      failedReviews += 1;
    }

    mastery = clamp(mastery);
    confidence = clamp(confidence);

    nextReviewAt = calculateNextReview(
      attempt,
      successfulReviews,
    );

    lastSeenAt = attempt.createdAt;

    lastInteractionDates.set(
      attempt.interactionId,
      attemptDate,
    );
  }

  const latestAttempt = attempts[attempts.length - 1];

  return {
    mastery: round4(mastery),
    confidence: round4(confidence),

    currentState: determineState(
      mastery,
      confidence,
      successfulReviews,
      latestAttempt.isCorrect,
    ),

    firstSeenAt: attempts[0].createdAt,
    lastSeenAt: latestAttempt.createdAt,
    lastSuccessAt,

    successfulReviews,
    failedReviews,

    nextReviewAt,
  };
}