import "server-only";

import { getPlayerLevelProgress } from "../gamification/player-level-v0";
import type { RatingEstimateStatus } from "../learning/knowledge-rating-v0";

export function getRatingProductStatus(status: RatingEstimateStatus | null) {
  if (status === "established") return "Niveau établi";
  if (status === "initial_estimate") return "Première estimation";
  return "Pas encore estimé";
}

export const KNOWLEDGE_STATE_LABELS = {
  learning: "En apprentissage",
  fragile: "À consolider",
  mastered: "Maîtrisé",
  reviewDue: "À revoir",
} as const;

export type RatingSnapshot = {
  id: string;
  date: string;
  rating: number;
  sourceType: "diagnostic" | "mission" | "unknown";
  estimateStatus: RatingEstimateStatus;
  modelVersion: string;
};

function chronological(snapshots: readonly RatingSnapshot[]) {
  return [...snapshots].sort((a, b) =>
    Date.parse(a.date) - Date.parse(b.date) || a.id.localeCompare(b.id));
}

/** Deltas in KR units. Never infer an unrecorded current snapshot. */
export function getRatingEvolution(
  currentRating: number | null,
  snapshots: readonly RatingSnapshot[],
  initialDiagnostic: RatingSnapshot | null = null,
) {
  const ordered = chronological(snapshots);
  const latest = ordered.at(-1);
  const previous = ordered.at(-2);
  const diagnostic = initialDiagnostic ?? ordered.find((s) => s.sourceType === "diagnostic") ?? null;
  const aligned = currentRating !== null && latest?.rating === currentRating;
  const previousRating = aligned && previous ? previous.rating : null;
  return {
    currentRating,
    previousRating,
    deltaFromPrevious: currentRating !== null && previousRating !== null
      ? Math.round((currentRating - previousRating) * 100) / 100 : null,
    deltaFromInitialDiagnostic: aligned && diagnostic && latest?.id !== diagnostic.id
      && Date.parse(diagnostic.date) <= Date.parse(latest.date)
      ? Math.round((currentRating - diagnostic.rating) * 100) / 100 : null,
  };
}

type RatingFact = {
  rating: number;
  estimate_status: RatingEstimateStatus;
  evidence_count: number;
};
type SnapshotFact = {
  id: string;
  created_at: string;
  rating: number;
  estimate_status: RatingEstimateStatus;
  model_version: string;
  source_diagnostic_run_id: string | null;
  source_mission_run_id: string | null;
};
type SummaryFact = {
  domain_id: string | null;
  total_seen: number;
  learning_count: number;
  fragile_count: number;
  mastered_count: number;
  review_due_count: number;
};

/** Private database transport contract. No raw Mastery or Confidence selected. */
export type PlayerProgressionFactsV1 = {
  user_id: string;
  as_of: string;
  global_rating: RatingFact | null;
  domains: { id: string; slug: string; name: string; sort_order: number }[];
  domain_ratings: (RatingFact & { domain_id: string })[];
  histories: {
    scope: "global" | "domain";
    domain_id: string | null;
    snapshots: SnapshotFact[];
    has_more: boolean;
    initial_diagnostic: SnapshotFact | null;
  }[];
  total_xp: number;
  streak: { current_streak: number; longest_streak: number; last_active_date: string | null } | null;
  knowledge_summaries: SummaryFact[];
};

function ratingModel(fact?: RatingFact | null) {
  const estimateStatus = fact?.estimate_status ?? null;
  return {
    rating: fact ? Number(fact.rating) : null,
    estimateStatus,
    evidenceCount: Number(fact?.evidence_count ?? 0),
    productStatus: getRatingProductStatus(estimateStatus),
    isEstablished: estimateStatus === "established",
  };
}
function snapshotModel(fact: SnapshotFact): RatingSnapshot {
  return {
    id: fact.id,
    date: fact.created_at,
    rating: Number(fact.rating),
    sourceType: fact.source_diagnostic_run_id ? "diagnostic"
      : fact.source_mission_run_id ? "mission" : "unknown",
    estimateStatus: fact.estimate_status,
    modelVersion: fact.model_version,
  };
}
function summaryModel(fact?: SummaryFact) {
  return {
    totalSeen: Number(fact?.total_seen ?? 0),
    learningCount: Number(fact?.learning_count ?? 0),
    fragileCount: Number(fact?.fragile_count ?? 0),
    masteredCount: Number(fact?.mastered_count ?? 0),
    reviewDueCount: Number(fact?.review_due_count ?? 0),
  };
}

export function buildPlayerProgressionV1(userId: string, facts: PlayerProgressionFactsV1) {
  if (facts.user_id !== userId) throw new Error("Progression ownership mismatch");
  function history(scope: "global" | "domain", domainId: string | null) {
    const fact = facts.histories.find((h) => h.scope === scope && h.domain_id === domainId);
    return {
      snapshots: chronological((fact?.snapshots ?? []).map(snapshotModel)),
      hasMore: fact?.has_more ?? false,
      initialDiagnostic: fact?.initial_diagnostic ? snapshotModel(fact.initial_diagnostic) : null,
    };
  }
  const globalRating = ratingModel(facts.global_rating);
  const globalHistory = history("global", null);
  const knowledge = summaryModel(facts.knowledge_summaries.find((s) => s.domain_id === null));
  return {
    modelVersion: "v1" as const,
    asOf: facts.as_of,
    knowledgeRating: {
      ...globalRating,
      history: globalHistory,
      evolution: getRatingEvolution(globalRating.rating, globalHistory.snapshots, globalHistory.initialDiagnostic),
    },
    domains: [...facts.domains].sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id)).map((domain) => {
      const rating = ratingModel(facts.domain_ratings.find((r) => r.domain_id === domain.id));
      const domainHistory = history("domain", domain.id);
      return {
        domainId: domain.id,
        slug: domain.slug,
        name: domain.name,
        sortOrder: domain.sort_order,
        ...rating,
        history: domainHistory,
        evolution: getRatingEvolution(rating.rating, domainHistory.snapshots, domainHistory.initialDiagnostic),
        knowledge: summaryModel(facts.knowledge_summaries.find((s) => s.domain_id === domain.id)),
      };
    }),
    xp: { totalXp: Number(facts.total_xp), playerProgress: getPlayerLevelProgress(Number(facts.total_xp)) },
    streak: {
      currentStreak: Number(facts.streak?.current_streak ?? 0),
      longestStreak: Number(facts.streak?.longest_streak ?? 0),
      lastActiveDate: facts.streak?.last_active_date ?? null,
    },
    knowledge: { totalKnown: knowledge.totalSeen, ...knowledge, unseenCount: null },
  };
}

export type PlayerProgressionV1 = ReturnType<typeof buildPlayerProgressionV1>;
