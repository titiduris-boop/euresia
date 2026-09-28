// =========================================================
// Culture Point G — Knowledge Rating V0.1
// =========================================================
//
// Knowledge Rating:
// - 0 -> 1000
// - independent from XP
// - based on distinct Knowledge Nodes
// - uncertainty must make early Ratings conservative
//
// Difficulty anchors:
//
// 1 -> 300
// 2 -> 450
// 3 -> 600
// 4 -> 750
// 5 -> 900
//
// Key V0.1 change:
//
// raw ability != displayed Rating
//
// With little evidence, the estimate is shrunk toward
// a conservative baseline.
//
// As Confidence + independent evidence grow,
// displayed Rating converges toward raw ability.
// =========================================================

export const KNOWLEDGE_RATING_MODEL_VERSION =
  "v0.1";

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
  domains:
    DomainRatingV0[];

  global:
    | GlobalRatingV0
    | null;

  modelVersion:
    string;
};

// =========================================================
// Constants
// =========================================================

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

const DEFAULT_DOMAIN_COUNT =
  7;

// A player with almost no evidence should not immediately
// receive a 600+ Rating.
//
// 300 represents our conservative prior / baseline.
// It is NOT a minimum Rating.

const RATING_PRIOR =
  300;

// Mastery 0.70 = roughly reliable at that difficulty.

const RELIABLE_MASTERY =
  0.7;

const MASTERY_RATING_RANGE =
  300;

// =========================================================
// Helpers
// =========================================================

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
        total +
        value,
      0,
    ) /
    values.length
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
    totalWeight <=
    0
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
    ) /
    totalWeight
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
    average(
      values,
    );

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

// =========================================================
// Difficulty
// =========================================================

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
    ] ??
    600
  );
}

// =========================================================
// Raw Node ability
// =========================================================
//
// Example:
//
// Difficulty 3
// anchor = 600
//
// Mastery 0.70 -> 600
// Mastery 0.90 -> 660
// Mastery 0.40 -> 510
// =========================================================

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

// =========================================================
// Evidence weight
// =========================================================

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
    confidence *
      0.75;

  const importanceWeight =
    0.8 +
    (
      importance -
      1
    ) *
      0.1;

  return (
    confidenceWeight *
    importanceWeight
  );
}

// =========================================================
// Domain Confidence
// =========================================================
//
// Confidence depends on:
//
// - confidence in each Knowledge Node
// - number of DISTINCT Knowledge Nodes observed
//
// It does NOT depend on total DB size.
//
// Approximate evidence-volume component:
//
// 1 node  -> 28%
// 3 nodes -> 63%
// 5 nodes -> 81%
// 8 nodes -> 93%
// =========================================================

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

// =========================================================
// Conservative calibration
// =========================================================
//
// THIS IS THE MAIN V0.1 CHANGE.
//
// We calculate a raw ability estimate first.
//
// Then:
//
// displayedRating =
// prior + trust * (rawRating - prior)
//
// trust = sqrt(domainConfidence)
//
// Why sqrt?
//
// It remains conservative early,
// but does not take forever to converge.
//
// Example with raw Rating = 600:
//
// confidence 0.15 -> ~416
// confidence 0.35 -> ~477
// confidence 0.50 -> ~512
// confidence 0.70 -> ~551
// confidence 1.00 -> 600
//
// If raw ability is BELOW the prior,
// the exact same rule applies:
// uncertainty pulls the estimate toward 300.
// =========================================================

function calibrateRating({
  rawRating,
  confidence,
}: {
  rawRating: number;
  confidence: number;
}) {
  const trust =
    Math.sqrt(
      clamp(
        confidence,
        0,
        1,
      ),
    );

  return clamp(
    RATING_PRIOR +
      trust *
        (
          rawRating -
          RATING_PRIOR
        ),
    0,
    1000,
  );
}

// =========================================================
// Domain Rating
// =========================================================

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

  // First estimate actual ability.

  const rawRating =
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

  // Then make early estimates conservative.

  const rating =
    calibrateRating({
      rawRating,
      confidence,
    });

  const evidenceCount =
    evidence.length;

  // -------------------------------------------------------
  // Stricter V0.1 establishment threshold.
  //
  // A diagnostic with only a few questions/domain
  // must remain an "Estimation initiale".
  // -------------------------------------------------------

  const estimateStatus:
    RatingEstimateStatus =
    evidenceCount >= 8 &&
    confidence >= 0.65
      ? "established"
      : "initial_estimate";

  return {
    domainId,

    rating:
      round2(
        rating,
      ),

    confidence:
      round4(
        confidence,
      ),

    evidenceCount,

    estimateStatus,
  };
}

// =========================================================
// Global Rating
// =========================================================
//
// 70% = observed Domain ability
// 30% = breadth / balance
//
// Missing Domains never become Rating 0.
// =========================================================

function calculateGlobalRating({
  domainRatings,
  totalEvidenceCount,
  expectedDomainCount,
}: {
  domainRatings:
    DomainRatingV0[];

  totalEvidenceCount:
    number;

  expectedDomainCount:
    number;
}): GlobalRatingV0 | null {
  if (
    domainRatings.length ===
    0
  ) {
    return null;
  }

  // -------------------------------------------------------
  // Average observed ability
  // -------------------------------------------------------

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

  const balancePenalty =
    clamp(
      deviation *
        0.25,
      0,
      150,
    );

  // -------------------------------------------------------
  // Breadth
  // -------------------------------------------------------

  const breadthScore =
    clamp(
      meanRating *
        coverageRatio -
        balancePenalty,
      0,
      1000,
    );

  const globalRating =
    clamp(
      meanRating *
        0.7 +
        breadthScore *
          0.3,
      0,
      1000,
    );

  // -------------------------------------------------------
  // Global confidence
  // -------------------------------------------------------

  const averageDomainConfidence =
    average(
      domainRatings.map(
        (domain) =>
          domain.confidence,
      ),
    );

  const coverageConfidence =
    0.4 +
    coverageRatio *
      0.6;

  const globalConfidence =
    clamp(
      averageDomainConfidence *
        coverageConfidence,
      0,
      1,
    );

  // -------------------------------------------------------
  // "Niveau établi" should require substantially more
  // evidence than the initial 18-question Diagnostic.
  // -------------------------------------------------------

  const estimateStatus:
    RatingEstimateStatus =
    domainRatings.length >=
      expectedDomainCount &&
    totalEvidenceCount >=
      40 &&
    globalConfidence >=
      0.6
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
  // One current state per Knowledge Node.
  //
  // Repeating the same Knowledge cannot create
  // artificial independent evidence.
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
      ) ??
      [];

    existing.push(
      item,
    );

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
        (
          a,
          b,
        ) =>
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