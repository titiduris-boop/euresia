// =========================================================
// Culture Point G — Knowledge Rating V0
// =========================================================
//
// Knowledge Rating:
// - 0 -> 1000
// - measures estimated knowledge ability
// - independent from XP
// - based on Knowledge Nodes, not raw question count
//
// Difficulty anchors:
//
// 1 -> 300
// 2 -> 450
// 3 -> 600
// 4 -> 750
// 5 -> 900
//
// Mastery adjusts the anchor.
// Confidence controls how trustworthy the estimate is.
// Importance influences evidence weight.
//
// =========================================================

export const KNOWLEDGE_RATING_MODEL_VERSION =
  "v0";

export type RatingEstimateStatus =
  | "initial_estimate"
  | "established";

export type KnowledgeRatingEvidence = {
  knowledgeNodeId: string;
  domainId: string;

  baseDifficulty: number;
  importance: number;

  mastery: number;
  confidence: number;
};

export type DomainRatingV0 = {
  domainId: string;

  rating: number;
  confidence: number;

  evidenceCount: number;

  estimateStatus:
    RatingEstimateStatus;
};

export type GlobalRatingV0 = {
  rating: number;
  confidence: number;

  evidenceCount: number;

  ratedDomainCount: number;

  estimateStatus:
    RatingEstimateStatus;

  breadthScore: number;

  balancePenalty: number;
};

export type KnowledgeRatingResultV0 = {
  domains: DomainRatingV0[];

  global:
    | GlobalRatingV0
    | null;

  modelVersion: string;
};

// ---------------------------------------------------------
// Constants
// ---------------------------------------------------------

const DIFFICULTY_ANCHORS: Record<
  number,
  number
> = {
  1: 300,
  2: 450,
  3: 600,
  4: 750,
  5: 900,
};

const DEFAULT_DOMAIN_COUNT = 7;

// Mastery 0.70 means:
// "roughly reliable at this difficulty".
//
// Above it -> rating rises.
// Below it -> rating falls.

const RELIABLE_MASTERY = 0.7;

const MASTERY_RATING_RANGE = 300;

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

function round2(
  value: number,
) {
  return (
    Math.round(
      value * 100,
    ) / 100
  );
}

function round4(
  value: number,
) {
  return (
    Math.round(
      value * 10000,
    ) / 10000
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

function weightedAverage(
  values: Array<{
    value: number;
    weight: number;
  }>,
) {
  if (
    values.length === 0
  ) {
    return 0;
  }

  const totalWeight =
    values.reduce(
      (
        total,
        item,
      ) =>
        total +
        item.weight,
      0,
    );

  if (
    totalWeight <= 0
  ) {
    return average(
      values.map(
        (item) =>
          item.value,
      ),
    );
  }

  return (
    values.reduce(
      (
        total,
        item,
      ) =>
        total +
        item.value *
          item.weight,
      0,
    ) / totalWeight
  );
}

function standardDeviation(
  values: number[],
) {
  if (
    values.length <= 1
  ) {
    return 0;
  }

  const mean =
    average(values);

  const variance =
    average(
      values.map(
        (value) =>
          Math.pow(
            value -
              mean,
            2,
          ),
      ),
    );

  return Math.sqrt(
    variance,
  );
}

// ---------------------------------------------------------
// Difficulty
// ---------------------------------------------------------

function getDifficultyAnchor(
  difficulty: number,
) {
  const roundedDifficulty =
    Math.round(
      clamp(
        difficulty,
        1,
        5,
      ),
    );

  return (
    DIFFICULTY_ANCHORS[
      roundedDifficulty
    ] ?? 600
  );
}

// ---------------------------------------------------------
// Node ability
// ---------------------------------------------------------
//
// Example:
//
// Difficulty 3
// anchor = 600
//
// Mastery 0.70
// -> ~600
//
// Mastery 0.90
// -> ~660
//
// Mastery 0.40
// -> ~510
//
// ---------------------------------------------------------

function calculateNodeRating(
  evidence:
    KnowledgeRatingEvidence,
) {
  const anchor =
    getDifficultyAnchor(
      evidence.baseDifficulty,
    );

  const mastery =
    clamp(
      evidence.mastery,
      0,
      1,
    );

  const masteryAdjustment =
    (
      mastery -
      RELIABLE_MASTERY
    ) *
    MASTERY_RATING_RANGE;

  return clamp(
    anchor +
      masteryAdjustment,
    0,
    1000,
  );
}

// ---------------------------------------------------------
// Evidence weight
// ---------------------------------------------------------
//
// Low-confidence evidence still contributes,
// but much less.
//
// Importance slightly increases weight.
//
// This prevents:
// - one lucky answer dominating the rating
// - low-confidence estimates being treated as certain
//
// ---------------------------------------------------------

function calculateEvidenceWeight(
  evidence:
    KnowledgeRatingEvidence,
) {
  const confidence =
    clamp(
      evidence.confidence,
      0,
      1,
    );

  const importance =
    clamp(
      evidence.importance,
      1,
      5,
    );

  const confidenceWeight =
    0.25 +
    confidence * 0.75;

  const importanceWeight =
    0.8 +
    (
      importance - 1
    ) *
      0.1;

  return (
    confidenceWeight *
    importanceWeight
  );
}

// ---------------------------------------------------------
// Domain confidence
// ---------------------------------------------------------
//
// Confidence increases with:
//
// - stronger evidence
// - several different Knowledge Nodes
//
// It does NOT depend on:
// total Knowledge Nodes existing in the database.
//
// Adding new content therefore does not tank
// an existing user's confidence.
// ---------------------------------------------------------

function calculateDomainConfidence(
  evidence:
    KnowledgeRatingEvidence[],
) {
  if (
    evidence.length === 0
  ) {
    return 0;
  }

  const averageConfidence =
    weightedAverage(
      evidence.map(
        (item) => ({
          value:
            clamp(
              item.confidence,
              0,
              1,
            ),

          weight:
            clamp(
              item.importance,
              1,
              5,
            ),
        }),
      ),
    );

  // Saturates progressively.
  //
  // 1 node  -> ~28%
  // 3 nodes -> ~63%
  // 5 nodes -> ~81%
  // 8 nodes -> ~93%

  const evidenceVolume =
    1 -
    Math.exp(
      -evidence.length /
        3,
    );

  return clamp(
    averageConfidence *
      evidenceVolume,
    0,
    1,
  );
}

// ---------------------------------------------------------
// Domain Rating
// ---------------------------------------------------------

function calculateDomainRating(
  domainId: string,
  evidence:
    KnowledgeRatingEvidence[],
): DomainRatingV0 {
  const weightedRatings =
    evidence.map(
      (item) => ({
        value:
          calculateNodeRating(
            item,
          ),

        weight:
          calculateEvidenceWeight(
            item,
          ),
      }),
    );

  const rating =
    clamp(
      weightedAverage(
        weightedRatings,
      ),
      0,
      1000,
    );

  const confidence =
    calculateDomainConfidence(
      evidence,
    );

  const evidenceCount =
    evidence.length;

  // V0 threshold.
  //
  // At least several distinct Knowledge Nodes
  // are required before presenting the rating
  // as established.

  const estimateStatus:
    RatingEstimateStatus =
    evidenceCount >= 3 &&
    confidence >= 0.45
      ? "established"
      : "initial_estimate";

  return {
    domainId,

    rating:
      round2(rating),

    confidence:
      round4(
        confidence,
      ),

    evidenceCount,

    estimateStatus,
  };
}

// ---------------------------------------------------------
// Global Rating
// ---------------------------------------------------------
//
// ~70% = average domain ability
// ~30% = breadth / balance
//
// Missing domains do NOT become rating 0.
//
// Instead:
// - rating remains provisional
// - breadth component is lower
// - global confidence stays low
//
// ---------------------------------------------------------

function calculateGlobalRating({
  domainRatings,
  totalEvidenceCount,
  expectedDomainCount,
}: {
  domainRatings:
    DomainRatingV0[];

  totalEvidenceCount: number;

  expectedDomainCount:
    number;
}): GlobalRatingV0 | null {
  if (
    domainRatings.length ===
    0
  ) {
    return null;
  }

  // More reliable Domains influence
  // the mean more strongly.

  const meanRating =
    weightedAverage(
      domainRatings.map(
        (domain) => ({
          value:
            domain.rating,

          weight:
            0.25 +
            domain.confidence *
              0.75,
        }),
      ),
    );

  const coverageRatio =
    clamp(
      domainRatings.length /
        expectedDomainCount,
      0,
      1,
    );

  // -------------------------------------------------------
  // Balance
  // -------------------------------------------------------

  const deviation =
    standardDeviation(
      domainRatings.map(
        (domain) =>
          domain.rating,
      ),
    );

  // Max 150 points penalty.
  //
  // This rewards broad competence
  // without making one weaker Domain catastrophic.

  const balancePenalty =
    clamp(
      deviation * 0.25,
      0,
      150,
    );

  // -------------------------------------------------------
  // Breadth component
  // -------------------------------------------------------
  //
  // A user assessed in only one Domain can still receive
  // an initial global estimate, but it remains conservative.
  //
  // As more Domains are observed, this component increases.
  // -------------------------------------------------------

  const breadthScore =
    clamp(
      meanRating *
        coverageRatio -
        balancePenalty,
      0,
      1000,
    );

  // 70% ability
  // 30% breadth / balance

  const globalRating =
    clamp(
      meanRating * 0.7 +
        breadthScore *
          0.3,
      0,
      1000,
    );

  const averageDomainConfidence =
    average(
      domainRatings.map(
        (domain) =>
          domain.confidence,
      ),
    );

  // Confidence is also limited
  // by Domain coverage.

  const coverageConfidence =
    0.4 +
    coverageRatio * 0.6;

  const globalConfidence =
    clamp(
      averageDomainConfidence *
        coverageConfidence,
      0,
      1,
    );

  // Diagnostic target:
  // enough independent evidence +
  // several Domains before saying
  // "Niveau établi".

  const estimateStatus:
    RatingEstimateStatus =
    domainRatings.length >= 5 &&
    totalEvidenceCount >= 12 &&
    globalConfidence >= 0.4
      ? "established"
      : "initial_estimate";

  return {
    rating:
      round2(
        globalRating,
      ),

    confidence:
      round4(
        globalConfidence,
      ),

    evidenceCount:
      totalEvidenceCount,

    ratedDomainCount:
      domainRatings.length,

    estimateStatus,

    breadthScore:
      round2(
        breadthScore,
      ),

    balancePenalty:
      round2(
        balancePenalty,
      ),
  };
}

// =========================================================
// Public API
// =========================================================

export function calculateKnowledgeRatingV0({
  evidence,
  expectedDomainCount =
    DEFAULT_DOMAIN_COUNT,
}: {
  evidence:
    KnowledgeRatingEvidence[];

  expectedDomainCount?:
    number;
}): KnowledgeRatingResultV0 {
  // -------------------------------------------------------
  // Deduplicate by Knowledge Node.
  //
  // Rating is based on current state of each Knowledge Node,
  // not on how many times the same question was farmed.
  // -------------------------------------------------------

  const uniqueEvidence =
    new Map<
      string,
      KnowledgeRatingEvidence
    >();

  for (
    const item of evidence
  ) {
    uniqueEvidence.set(
      item.knowledgeNodeId,
      item,
    );
  }

  const deduplicated =
    Array.from(
      uniqueEvidence.values(),
    );

  // -------------------------------------------------------
  // Group by Domain
  // -------------------------------------------------------

  const evidenceByDomain =
    new Map<
      string,
      KnowledgeRatingEvidence[]
    >();

  for (
    const item of deduplicated
  ) {
    const existing =
      evidenceByDomain.get(
        item.domainId,
      ) ?? [];

    existing.push(item);

    evidenceByDomain.set(
      item.domainId,
      existing,
    );
  }

  // -------------------------------------------------------
  // Domain Ratings
  // -------------------------------------------------------

  const domains =
    Array.from(
      evidenceByDomain.entries(),
    )
      .map(
        ([
          domainId,
          domainEvidence,
        ]) =>
          calculateDomainRating(
            domainId,
            domainEvidence,
          ),
      )
      .sort(
        (a, b) =>
          a.domainId.localeCompare(
            b.domainId,
          ),
      );

  // -------------------------------------------------------
  // Global Rating
  // -------------------------------------------------------

  const global =
    calculateGlobalRating({
      domainRatings:
        domains,

      totalEvidenceCount:
        deduplicated.length,

      expectedDomainCount,
    });

  return {
    domains,

    global,

    modelVersion:
      KNOWLEDGE_RATING_MODEL_VERSION,
  };
}