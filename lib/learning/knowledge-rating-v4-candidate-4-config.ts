/**
 * Euresia V4 Candidate 4: versioned, pure experiment configuration.
 * Neither profile is approved for player scoring or database writes.
 * The `spec` profile reproduces the proposed update equation; `guarded`
 * changes only explicitly named parameters to explore stability.
 */
export type Candidate4Format = "qcm" | "true_false" | "short_answer";
export type Candidate4Context = "initial" | "deep_test" | "lesson" | "review";
export type Candidate4Difficulty = 1 | 2 | 3 | 4 | 5;

export type Candidate4Config = Readonly<{
  paramsVersion: string;
  initialTheta: number;
  logisticScale: number;
  difficultyAnchors: Readonly<Record<Candidate4Difficulty, number>>;
  importanceWeights: Readonly<Record<Candidate4Difficulty, number>>;
  formatWeights: Readonly<Record<Candidate4Format, number>>;
  kByContext: Readonly<Record<Candidate4Context, number>>;
  kDecayHorizon: number;
  kDecayFloor: number;
  maxAbsDelta: number;
  sameNodeSessionMultiplier: number;
  sameInteractionWithin24hMultiplier: number;
  sameInteractionLaterMultiplier: number;
  hintMultiplier: number;
  retryMultiplier: number;
  reliability: Readonly<{
    distinctNodeHorizon: number;
    contextEvidence: Readonly<Record<Candidate4Context, number>>;
    formatEvidence: Readonly<Record<Candidate4Format, number>>;
    establishedMinNodes: number;
    establishedMinReliability: number;
  }>;
}>;

const proposal = {
  initialTheta: 500,
  logisticScale: 150,
  difficultyAnchors: { 1: 150, 2: 300, 3: 500, 4: 700, 5: 850 },
  importanceWeights: { 1: 0.6, 2: 0.8, 3: 1, 4: 1.2, 5: 1.4 },
  formatWeights: { short_answer: 1.2, qcm: 1, true_false: 0.7 },
  kByContext: { initial: 80, deep_test: 40, review: 25, lesson: 12 },
  kDecayHorizon: 40,
  kDecayFloor: 0.4,
  maxAbsDelta: 1000,
  sameNodeSessionMultiplier: 1,
  sameInteractionWithin24hMultiplier: 1,
  sameInteractionLaterMultiplier: 1,
  hintMultiplier: 1,
  retryMultiplier: 1,
  reliability: {
    // Experimental companion indicator, NOT an IRT-calibrated probability.
    distinctNodeHorizon: 5,
    contextEvidence: { initial: 1, deep_test: 1, review: 1, lesson: 0.35 },
    formatEvidence: { qcm: 0.75, true_false: 0.55, short_answer: 1 },
    establishedMinNodes: 8,
    establishedMinReliability: 0.6,
  },
} as const;

function freezeConfig<T extends Candidate4Config>(value: T): Readonly<T> {
  Object.freeze(value.difficultyAnchors);
  Object.freeze(value.importanceWeights);
  Object.freeze(value.formatWeights);
  Object.freeze(value.kByContext);
  Object.freeze(value.reliability.contextEvidence);
  Object.freeze(value.reliability.formatEvidence);
  Object.freeze(value.reliability);
  return Object.freeze(value);
}

export const CANDIDATE4_SPEC_CONFIG: Candidate4Config = freezeConfig({
  ...proposal,
  paramsVersion: "v4-c4-spec-2026-10-16",
});

export const CANDIDATE4_GUARDED_CONFIG: Candidate4Config = freezeConfig({
  ...proposal,
  paramsVersion: "v4-c4-guarded-2026-10-16",
  // Hypotheses for comparison, not data-calibrated recommendations.
  kByContext: { initial: 60, deep_test: 35, review: 25, lesson: 12 },
  maxAbsDelta: 32,
  sameNodeSessionMultiplier: 0.3,
  sameInteractionWithin24hMultiplier: 0.15,
  sameInteractionLaterMultiplier: 0.6,
  hintMultiplier: 0.5,
  retryMultiplier: 0.55,
});
