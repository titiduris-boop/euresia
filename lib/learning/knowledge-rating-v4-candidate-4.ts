/**
 * Euresia V4 Candidate 4 - deterministic shadow/replay ONLY.
 * Pure Elo/IRT-inspired contextual scoring; NEVER imported by player runtime.
 * No database, network, I/O, XP, rewards, or production writes.
 *
 * Replays immutable attempts by (answeredAt, attemptId), with stable IDs.
 * Every score is a candidate estimate, not a statistically calibrated ability.
 */
import {
  CANDIDATE4_SPEC_CONFIG,
  type Candidate4Config,
  type Candidate4Context,
  type Candidate4Difficulty,
  type Candidate4Format,
} from "./knowledge-rating-v4-candidate-4-config.ts";

export type Candidate4Attempt = Readonly<{
  attemptId: string;
  contentReleaseId: string;
  domainId: string;
  knowledgeNodeId: string;
  interactionId: string;
  sessionId: string;
  answeredAt: string; // ISO timestamp, with timezone
  difficulty: Candidate4Difficulty;
  importance: Candidate4Difficulty;
  format: Candidate4Format;
  context: Candidate4Context;
  isCorrect: boolean;
  /** Required for QCM: do not silently assume four options in historical data. */
  optionCount?: number;
  hintUsed?: boolean;
  attemptNumber?: number;
}>;

export type Candidate4Domain = Readonly<{
  domainId: string;
  masteryScore: number;
  reliability: number;
  distinctKnowledge: number;
  scoredAnswers: number;
  status: "provisional" | "established";
}>;

export type Candidate4Trace = Readonly<{
  attemptId: string;
  contentReleaseId: string;
  domainId: string;
  knowledgeNodeId: string;
  sessionId: string;
  paramsVersion: string;
  status: "scored" | "duplicate-attempt" | "same-item-same-session";
  thetaBefore: number;
  thetaAfter: number;
  expectedSuccess: number | null;
  effectiveK: number;
  rawDelta: number;
  appliedDelta: number;
  repeatMultiplier: number;
  sameNodeMultiplier: number;
}>;

export type Candidate4Result = Readonly<{
  paramsVersion: string;
  domains: Candidate4Domain[];
  global: null | Readonly<{
    masteryScore: number;
    reliability: number;
    breadth: number;
    domainCount: number;
    status: "partial" | "all-domains-observed";
  }>;
  trace: Candidate4Trace[];
}>;

type MutableDomain = {
  theta: number;
  scoredAnswers: number;
  nodeEvidence: Map<string, number>;
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const r2 = (n: number) => Math.round(n * 100) / 100;
const r4 = (n: number) => Math.round(n * 10000) / 10000;
const DAY_MS = 86_400_000;

function requireNumber(value: number, name: string, min: number, max: number) {
  if (!Number.isFinite(value) || value < min || value > max) throw new Error(`Invalid ${name}`);
}

function validateConfig(config: Candidate4Config) {
  if (!config.paramsVersion) throw new Error("A versioned config is mandatory");
  requireNumber(config.initialTheta, "initialTheta", 0, 1000);
  requireNumber(config.logisticScale, "logisticScale", 0.01, 1e9);
  requireNumber(config.kDecayHorizon, "kDecayHorizon", 0.01, 1e9);
  requireNumber(config.kDecayFloor, "kDecayFloor", 0, 1);
  requireNumber(config.maxAbsDelta, "maxAbsDelta", 0.01, 1000);
  for (const k of ["sameNodeSessionMultiplier", "sameInteractionWithin24hMultiplier", "sameInteractionLaterMultiplier", "hintMultiplier", "retryMultiplier"] as const)
    requireNumber(config[k], k, 0, 1);
  for (const d of [1, 2, 3, 4, 5] as const) {
    requireNumber(config.difficultyAnchors[d], `anchor${d}`, 0, 1000);
    requireNumber(config.importanceWeights[d], `importance${d}`, 0, 10);
  }
  for (const fmt of ["qcm", "true_false", "short_answer"] as const) {
    requireNumber(config.formatWeights[fmt], `formatWeight:${fmt}`, 0, 10);
    requireNumber(config.reliability.formatEvidence[fmt], `formatEvidence:${fmt}`, 0, 1);
  }
  for (const ctx of ["initial", "deep_test", "lesson", "review"] as const) {
    requireNumber(config.kByContext[ctx], `k:${ctx}`, 0, 1000);
    requireNumber(config.reliability.contextEvidence[ctx], `contextEvidence:${ctx}`, 0, 1);
  }
  requireNumber(config.reliability.distinctNodeHorizon, "distinctNodeHorizon", 0.01, 1e6);
  requireNumber(config.reliability.establishedMinNodes, "establishedMinNodes", 1, 1e6);
  requireNumber(config.reliability.establishedMinReliability, "establishedMinReliability", 0, 1);
}

function validateAttempt(a: Candidate4Attempt) {
  for (const key of ["attemptId", "contentReleaseId", "domainId", "knowledgeNodeId", "interactionId", "sessionId"] as const) {
    if (typeof a[key] !== "string" || !a[key].trim()) throw new Error(`Missing ${key}`);
  }
  if (typeof a.answeredAt !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/.test(a.answeredAt) || !/(Z|[+-]\d\d:\d\d)$/.test(a.answeredAt) || !Number.isFinite(Date.parse(a.answeredAt)))
    throw new Error("answeredAt must be an ISO timestamp with timezone");
  if (![1, 2, 3, 4, 5].includes(a.difficulty)) throw new Error("Invalid question difficulty");
  if (![1, 2, 3, 4, 5].includes(a.importance)) throw new Error("Invalid importance");
  if (!["qcm", "true_false", "short_answer"].includes(a.format)) throw new Error("Invalid question format");
  if (!["initial", "deep_test", "lesson", "review"].includes(a.context)) throw new Error("Invalid scoring context");
  if (typeof a.isCorrect !== "boolean") throw new Error("Missing boolean correctness");
  if (a.format === "qcm" && (!Number.isInteger(a.optionCount) || (a.optionCount ?? 0) < 3 || (a.optionCount ?? 0) > 20)) throw new Error("Explicit QCM optionCount (3-20) required");
  if (a.attemptNumber !== undefined && (!Number.isInteger(a.attemptNumber) || a.attemptNumber < 1)) throw new Error("Invalid attemptNumber");
}

export function candidate4GuessFloor(format: Candidate4Format, optionCount?: number): number {
  if (format === "true_false") return 0.5;
  if (format === "short_answer") return 0;
  if (format === "qcm") {
    if (!Number.isInteger(optionCount) || (optionCount ?? 0) < 3 || (optionCount ?? 0) > 20) throw new Error("QCM optionCount required");
    return 1 / (optionCount as number);
  }
  throw new Error("Unsupported question format");
}

export function candidate4ExpectedSuccess(theta: number, difficulty: Candidate4Difficulty, format: Candidate4Format, optionCount?: number, config: Candidate4Config = CANDIDATE4_SPEC_CONFIG): number {
  requireNumber(theta, "theta", 0, 1000);
  const anchor = config.difficultyAnchors[difficulty];
  requireNumber(anchor, "difficulty anchor", 0, 1000);
  const c = candidate4GuessFloor(format, optionCount);
  const sigmoid = 1 / (1 + Math.exp(-(theta - anchor) / config.logisticScale));
  return c + (1 - c) * sigmoid;
}

export function candidate4EffectiveK(context: Candidate4Context, priorAnswers: number, config: Candidate4Config = CANDIDATE4_SPEC_CONFIG): number {
  requireNumber(priorAnswers, "priorAnswers", 0, 1e9);
  const base = config.kByContext[context];
  requireNumber(base, "context K", 0, 1000);
  return base * Math.max(config.kDecayFloor, 1 / (1 + priorAnswers / config.kDecayHorizon));
}

function domainReliability(domain: MutableDomain, config: Candidate4Config): number {
  const strength = [...domain.nodeEvidence.values()];
  if (!strength.length) return 0;
  const mean = strength.reduce((s, v) => s + v, 0) / strength.length;
  return clamp(mean * (1 - Math.exp(-strength.length / config.reliability.distinctNodeHorizon)), 0, 1);
}

function serialKey(...parts: string[]) { return JSON.stringify(parts); }

/** Batch replay produces read-only, auditable intermediate deltas. */
export function calculateKnowledgeRatingV4Candidate4(
  inputAttempts: readonly Candidate4Attempt[],
  config: Candidate4Config = CANDIDATE4_SPEC_CONFIG,
  expectedDomainCount = 7,
): Candidate4Result {
  validateConfig(config);
  if (!Number.isInteger(expectedDomainCount) || expectedDomainCount < 1 || expectedDomainCount > 100) throw new Error("Invalid expected domain count");
  for (const a of inputAttempts) validateAttempt(a);
  const attempts = [...inputAttempts].sort((a, b) => Date.parse(a.answeredAt) - Date.parse(b.answeredAt) || a.attemptId.localeCompare(b.attemptId));
  const domains = new Map<string, MutableDomain>();
  const seenAttempts = new Map<string, string>();
  const seenItemSession = new Set<string>();
  const seenNodeSession = new Set<string>();
  const lastItemAt = new Map<string, number>();
  const nodeDomain = new Map<string, string>();
  const trace: Candidate4Trace[] = [];
  for (const a of attempts) {
    const knownDomain = nodeDomain.get(a.knowledgeNodeId);
    if (knownDomain && knownDomain !== a.domainId) throw new Error("One knowledge node belongs to more than one domain");
    nodeDomain.set(a.knowledgeNodeId, a.domainId);
    const d = domains.get(a.domainId) ?? {theta: config.initialTheta, scoredAnswers: 0, nodeEvidence: new Map<string, number>()};
    const before = d.theta;
    const base = {attemptId: a.attemptId, contentReleaseId: a.contentReleaseId, domainId: a.domainId, knowledgeNodeId: a.knowledgeNodeId, sessionId: a.sessionId, paramsVersion: config.paramsVersion, thetaBefore: r2(before)};
    const ignored = (status: "duplicate-attempt" | "same-item-same-session"): Candidate4Trace => ({...base, status, thetaAfter: r2(before), expectedSuccess: null, effectiveK: 0, rawDelta: 0, appliedDelta: 0, repeatMultiplier: 0, sameNodeMultiplier: 0});
    // Identical event replays are idempotent; conflicting IDs are corruption.
    const fingerprint = JSON.stringify([a.contentReleaseId,a.domainId,a.knowledgeNodeId,a.interactionId,a.sessionId,a.answeredAt,a.difficulty,a.importance,a.format,a.context,a.isCorrect,a.optionCount,a.hintUsed??false,a.attemptNumber??1]);
    const previousFingerprint = seenAttempts.get(a.attemptId);
    if (previousFingerprint !== undefined) {
      if (previousFingerprint !== fingerprint) throw new Error("Conflicting payload for immutable attemptId");
      trace.push(ignored("duplicate-attempt"));
      continue;
    }
    seenAttempts.set(a.attemptId, fingerprint);
    const itemSession = serialKey(a.sessionId, a.interactionId);
    if (seenItemSession.has(itemSession)) { trace.push(ignored("same-item-same-session")); continue; }
    seenItemSession.add(itemSession);
    const nodeSession = serialKey(a.sessionId, a.knowledgeNodeId);
    const sameNodeMultiplier = seenNodeSession.has(nodeSession) ? config.sameNodeSessionMultiplier : 1;
    seenNodeSession.add(nodeSession);
    const itemKey = serialKey(a.domainId, a.interactionId);
    const now = Date.parse(a.answeredAt);
    const last = lastItemAt.get(itemKey);
    const repeatMultiplier = last === undefined ? 1 : now - last < DAY_MS ? config.sameInteractionWithin24hMultiplier : config.sameInteractionLaterMultiplier;
    lastItemAt.set(itemKey, now);
    const expected = candidate4ExpectedSuccess(before, a.difficulty, a.format, a.optionCount, config);
    const k = candidate4EffectiveK(a.context, d.scoredAnswers, config);
    const hintMultiplier = a.hintUsed ? config.hintMultiplier : 1;
    const retryMultiplier = (a.attemptNumber ?? 1) > 1 ? config.retryMultiplier : 1;
    const rawDelta = k * config.importanceWeights[a.importance] * config.formatWeights[a.format] * (Number(a.isCorrect) - expected);
    const boundedDelta = clamp(rawDelta * sameNodeMultiplier * repeatMultiplier * hintMultiplier * retryMultiplier, -config.maxAbsDelta, config.maxAbsDelta);
    d.theta = clamp(d.theta + boundedDelta, 0, 1000);
    d.scoredAnswers += 1;
    const evidenceWeight = config.reliability.contextEvidence[a.context] * config.reliability.formatEvidence[a.format] * (a.hintUsed ? 0.5 : 1) * ((a.attemptNumber ?? 1) > 1 ? 0.5 : 1);
    d.nodeEvidence.set(a.knowledgeNodeId, Math.max(d.nodeEvidence.get(a.knowledgeNodeId) ?? 0, evidenceWeight));
    domains.set(a.domainId, d);
    trace.push({...base, status: "scored", thetaAfter: r2(d.theta), expectedSuccess: r4(expected), effectiveK: r4(k), rawDelta: r4(rawDelta), appliedDelta: r4(d.theta - before), repeatMultiplier, sameNodeMultiplier});
  }
  const result: Candidate4Domain[] = [...domains.entries()].map(([domainId, d]) => {
    const reliability = domainReliability(d, config);
    return {
      domainId,
      masteryScore: r2(d.theta),
      reliability: r4(reliability),
      distinctKnowledge: d.nodeEvidence.size,
      scoredAnswers: d.scoredAnswers,
      status: d.nodeEvidence.size >= config.reliability.establishedMinNodes && reliability >= config.reliability.establishedMinReliability ? "established" as const : "provisional" as const,
    };
  }).sort((a, b) => a.domainId.localeCompare(b.domainId));
  const global = result.length ? {
    masteryScore: r2(result.reduce((s,d)=>s+d.masteryScore,0)/result.length),
    reliability: r4(result.reduce((s,d)=>s+d.reliability,0)/result.length),
    breadth: r4(Math.min(1,result.length/expectedDomainCount)),
    domainCount: result.length,
    status: result.length < expectedDomainCount ? "partial" as const : "all-domains-observed" as const,
  } : null;
  return {paramsVersion: config.paramsVersion, domains: result, global, trace};
}
