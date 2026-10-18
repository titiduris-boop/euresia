/**
 * Euresia V4.9.2 admin lab: pure, deterministic SYNTHETIC comparison.
 * This module imports ONLY pure rating calculators. It never reads Supabase,
 * writes a rating, creates an XP event, or reconstructs a real KR snapshot.
 */
import {rebuildKnowledgeStateV0, type LearningAttemptV0} from "../learning/mastery-v0.ts";
import {calculateKnowledgeRatingV0, type KnowledgeRatingEvidence} from "../learning/knowledge-rating-v0.ts";
import {calculateKnowledgeRatingV4Candidate3} from "../learning/knowledge-rating-v4-candidate-3.ts";
import {calculateKnowledgeRatingV4Candidate4, type Candidate4Attempt} from "../learning/knowledge-rating-v4-candidate-4.ts";
import {calculateKnowledgeRatingV4Candidate4Stability} from "../learning/knowledge-rating-v4-candidate-4-stability.ts";
import {CANDIDATE4_GUARDED_CONFIG} from "../learning/knowledge-rating-v4-candidate-4-config.ts";
import {getScoringScenariosV492, type ScoringScenarioV492} from "./scoring-scenarios-v4-9-2.ts";

export type ModelIdV492 = "v01" | "c3" | "c4" | "v491";
export type RatingMetricV492 = Readonly<{
  score: number;
  reliability: number;
  status: string;
}>;
export type ModelFrameV492 = Readonly<{
  global: RatingMetricV492 | null;
  domains: Readonly<Record<string, RatingMetricV492>>;
  coveredDomains: number;
  version: string;
}>;
export type ModelStateV492 = Readonly<Record<ModelIdV492, ModelFrameV492>>;
export type StageV492 = Readonly<{
  index: number;
  totalAnswers: number;
  distinctKnowledge: number;
  models: ModelStateV492;
  mission: null | Readonly<{
    correct: number;
    total: number;
    newNodes: number;
    repeatedNodes: number;
    repeatsIgnored: number;
    cappedBySession: number;
    summary: string;
    explanation: string;
    nextStep: string;
    formats: readonly string[];
  }>;
}>;
export type ScenarioResultV492 = Readonly<{
  id: string;
  label: string;
  description: string;
  category: ScoringScenarioV492["category"];
  totalAnswers: number;
  domains: readonly string[];
  stages: readonly StageV492[];
}>;
export type ScoringLabDataV492 = Readonly<{
  experimental: true;
  dataSource: "synthetic-only";
  releaseVersion: "v4.9.2-local-shadow";
  scenarios: readonly ScenarioResultV492[];
}>;

const r2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const metric = (score: number, reliability: number, status: string): RatingMetricV492 => ({
  score: r2(score), reliability: r2(clamp(reliability)), status,
});

type NodeAttempts = {
  domainId: string;
  nodeId: string;
  difficulty: number;
  importance: number;
  attempts: LearningAttemptV0[];
};

function knowledgeEvidence(attempts: readonly Candidate4Attempt[]): KnowledgeRatingEvidence[] {
  const byNode = new Map<string, NodeAttempts>();
  for (const a of attempts) {
    const key = JSON.stringify([a.domainId, a.knowledgeNodeId]);
    const item = byNode.get(key) ?? {domainId: a.domainId, nodeId: a.knowledgeNodeId,
      difficulty: a.difficulty, importance: a.importance, attempts: []};
    item.attempts.push({
      interactionId: a.interactionId, interactionType: a.format,
      interactionDifficulty: a.difficulty, isCorrect: a.isCorrect,
      hintUsed: a.hintUsed ?? false, attemptNumber: a.attemptNumber ?? 1,
      createdAt: a.answeredAt,
    });
    byNode.set(key, item);
  }
  return [...byNode.values()].flatMap(n => {
    const state = rebuildKnowledgeStateV0(n.attempts);
    return state ? [{domainId: n.domainId, knowledgeNodeId: n.nodeId,
      baseDifficulty: n.difficulty, importance: n.importance,
      mastery: state.mastery, confidence: state.confidence}] : [];
  });
}

function recordFrom<T extends {domainId: string}>(items: readonly T[], convert: (item: T) => RatingMetricV492): Record<string, RatingMetricV492> {
  return Object.fromEntries(items.map(item => [item.domainId, convert(item)]));
}

function comparePrefix(attempts: readonly Candidate4Attempt[]): ModelStateV492 {
  const evidence = knowledgeEvidence(attempts);
  const v0 = calculateKnowledgeRatingV0({evidence});
  const c3 = calculateKnowledgeRatingV4Candidate3(evidence);
  const c4 = calculateKnowledgeRatingV4Candidate4(attempts, CANDIDATE4_GUARDED_CONFIG);
  const v491 = calculateKnowledgeRatingV4Candidate4Stability(attempts);
  return {
    v01: {
      global: v0.global ? metric(v0.global.rating, v0.global.confidence, v0.global.estimateStatus) : null,
      domains: recordFrom(v0.domains, d => metric(d.rating, d.confidence, d.estimateStatus)),
      coveredDomains: v0.domains.length, version: v0.modelVersion,
    },
    c3: {
      global: c3.global ? metric(c3.global.masteryScore, c3.global.reliability, c3.global.status) : null,
      domains: recordFrom(c3.domains, d => metric(d.masteryScore, d.reliability, d.status)),
      coveredDomains: c3.domains.length, version: c3.modelVersion,
    },
    c4: {
      global: c4.global ? metric(c4.global.masteryScore, c4.global.reliability, c4.global.status) : null,
      domains: recordFrom(c4.domains, d => metric(d.masteryScore, d.reliability, d.status)),
      coveredDomains: c4.domains.length, version: c4.paramsVersion,
    },
    v491: {
      global: v491.global ? metric(v491.global.masteryScore, v491.global.reliability, v491.global.status) : null,
      domains: recordFrom(v491.domains, d => metric(d.masteryScore, d.reliability, d.status)),
      coveredDomains: v491.domains.length, version: v491.paramsVersion,
    },
  };
}

function describeMission(
  before: readonly Candidate4Attempt[],
  played: readonly Candidate4Attempt[],
  stable: ReturnType<typeof calculateKnowledgeRatingV4Candidate4Stability>,
): NonNullable<StageV492["mission"]> {
  const seenNodes = new Set(before.map(a => JSON.stringify([a.domainId, a.knowledgeNodeId])));
  let newNodes = 0;
  let repeatedNodes = 0;
  for (const a of played) {
    const k = JSON.stringify([a.domainId, a.knowledgeNodeId]);
    if (seenNodes.has(k)) repeatedNodes++;
    else {newNodes++;seenNodes.add(k);}
  }
  const correct = played.filter(a => a.isCorrect).length;
  const tail = stable.trace.slice(before.length);
  const cappedBySession = tail.filter(t => t.limitedBySession).length;
  const repeatsIgnored = tail.filter(t => t.status !== "scored").length;
  const formats = played.map(a => {
    const type = a.format === "short_answer" ? "R\u00e9ponse libre" : a.format === "true_false" ? "Vrai/faux" : "QCM";
    return `${type} · niveau ${a.difficulty} · ${a.isCorrect ? "juste" : "incorrect"}`;
  });
  const summary = `${correct}/${played.length} bonnes r\u00e9ponses ; ${newNodes} nouvelle${newNodes > 1 ? "s" : ""} notion${newNodes > 1 ? "s" : ""} ; ${repeatedNodes} reprise${repeatedNodes > 1 ? "s" : ""}.`;
  const explanation = cappedBySession ? "Le plafond de variation par domaine et par session a limit\u00e9 certains mouvements."
    : repeatedNodes ? "Les connaissances d\u00e9j\u00e0 rencontr\u00e9es ont moins de poids que des preuves ind\u00e9pendantes."
    : correct < played.length ? "Une erreur apporte un nouvel indice, sans effacer les r\u00e9ussites pr\u00e9c\u00e9dentes."
    : "La hausse peut rester modeste si les questions sont attendues ou faciles.";
  const nextStep = correct < played.length
    ? "Consolider les notions manqu\u00e9es, puis les r\u00e9\u00e9valuer apr\u00e8s un d\u00e9lai."
    : repeatedNodes ? "Diversifier les notions et programmer des rappels espac\u00e9s."
    : "Explorer d'autres connaissances pour renforcer la couverture et la fiabilit\u00e9.";
  return {correct,total:played.length,newNodes,repeatedNodes,repeatsIgnored,cappedBySession,summary,explanation,nextStep,formats};
}

function compareScenario(s: ScoringScenarioV492): ScenarioResultV492 {
  const attempts = s.attempts;
  const totalStages = Math.ceil(attempts.length / 3);
  const frames: StageV492[] = [];
  for (let step = 0; step <= totalStages; step++) {
    const before = attempts.slice(0, Math.max(0,step-1) * 3);
    const prefix = attempts.slice(0, step * 3);
    const played = step === 0 ? [] : prefix.slice(before.length);
    // Identical synthetic prefix feeds all models; no real historic snapshots.
    const models = comparePrefix(prefix);
    const stable = step === 0 ? null : calculateKnowledgeRatingV4Candidate4Stability(prefix);
    frames.push({
      index: step,
      totalAnswers: prefix.length,
      distinctKnowledge: new Set(prefix.map(a => JSON.stringify([a.domainId, a.knowledgeNodeId]))).size,
      models,
      mission: stable ? describeMission(before,played,stable) : null,
    });
  }
  return {
    id: s.id,label: s.label,description: s.description,category: s.category,
    totalAnswers: attempts.length,
    domains: [...new Set(attempts.map(a => a.domainId))],
    stages: frames,
  };
}

export function buildScoringLabV492(): ScoringLabDataV492 {
  return {
    experimental: true,
    dataSource: "synthetic-only",
    releaseVersion: "v4.9.2-local-shadow",
    scenarios: getScoringScenariosV492().map(compareScenario),
  };
}
