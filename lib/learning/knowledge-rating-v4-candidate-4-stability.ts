/**
 * Eurésia V4.9.1 — Candidate 4 stability experiment (read-only, pure).
 * Does not replace Candidate 4, V0.1 or Candidate 3; never wired to players.
 * Reuses the original Candidate 4's input validation, chronological ordering,
 * idempotence and anti-double-counting, then replays its eligible answers.
 * Deltas are recomputed at the NEW theta — do not post-process a finished score.
 */
import {
  candidate4ExpectedSuccess,
  candidate4EffectiveK,
  calculateKnowledgeRatingV4Candidate4,
  type Candidate4Attempt,
  type Candidate4Domain,
  type Candidate4Trace,
} from "./knowledge-rating-v4-candidate-4.ts";
import {
  CANDIDATE4_GUARDED_CONFIG,
  type Candidate4Config,
} from "./knowledge-rating-v4-candidate-4-config.ts";

export type Candidate4StabilityPolicy = Readonly<{
  paramsVersion: string;
  /** Lifetime dampening for each already-observed knowledge node. */
  nodeRepeatDecay: number;
  /** A real spaced review remains meaningful, never an automatic zero. */
  nodeRepeatFloor: number;
  /** Max absolute total movement within one domain and one session. */
  maxAbsPerDomainSession: number;
}>;

export const C4_V491_STABILITY_POLICY: Candidate4StabilityPolicy = Object.freeze({
  paramsVersion: "v4-c4-stability-experiment-2026-10-16",
  nodeRepeatDecay: 0.75,
  nodeRepeatFloor: 0.08,
  maxAbsPerDomainSession: 45,
});

export type Candidate4StabilityTrace = Readonly<Candidate4Trace & {
  context: Candidate4Attempt["context"];
  nodePriorObservations: number;
  nodeLifetimeMultiplier: number;
  sessionAbsRemainingBefore: number;
  limitedBySession: boolean;
}>;

export type Candidate4StabilityResult = Readonly<{
  paramsVersion: string;
  baseParamsVersion: string;
  policyParamsVersion: string;
  domains: Candidate4Domain[];
  global: ReturnType<typeof calculateKnowledgeRatingV4Candidate4>["global"];
  trace: Candidate4StabilityTrace[];
}>;

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const r2 = (x: number) => Math.round(x * 100) / 100;
const r4 = (x: number) => Math.round(x * 10000) / 10000;
const key = (...s: string[]) => JSON.stringify(s);

function validatePolicy(policy: Candidate4StabilityPolicy): void {
  if (typeof policy.paramsVersion !== "string" || !policy.paramsVersion.trim()) throw new Error("Stability policy version required");
  if (!Number.isFinite(policy.nodeRepeatDecay) || policy.nodeRepeatDecay < 0 || policy.nodeRepeatDecay > 100) throw new Error("Invalid nodeRepeatDecay");
  if (!Number.isFinite(policy.nodeRepeatFloor) || policy.nodeRepeatFloor < 0 || policy.nodeRepeatFloor > 1) throw new Error("Invalid nodeRepeatFloor");
  if (!Number.isFinite(policy.maxAbsPerDomainSession) || policy.maxAbsPerDomainSession <= 0 || policy.maxAbsPerDomainSession > 1000) throw new Error("Invalid maxAbsPerDomainSession");
}

/** The same attempts result in the same trace regardless of the array order. */
export function calculateKnowledgeRatingV4Candidate4Stability(
  inputAttempts: readonly Candidate4Attempt[],
  config: Candidate4Config = CANDIDATE4_GUARDED_CONFIG,
  policy: Candidate4StabilityPolicy = C4_V491_STABILITY_POLICY,
  expectedDomainCount = 7,
): Candidate4StabilityResult {
  validatePolicy(policy);
  // Original C4 validates ALL records, including ignored duplicates. It rejects
  // missing release IDs/contexts, malformed dates, and conflicting attempt IDs.
  const baseline = calculateKnowledgeRatingV4Candidate4(inputAttempts, config, expectedDomainCount);
  const ordered = [...inputAttempts].sort((a, b) => Date.parse(a.answeredAt) - Date.parse(b.answeredAt) || a.attemptId.localeCompare(b.attemptId));
  if (ordered.length !== baseline.trace.length) throw new Error("Candidate 4 trace length mismatch");

  const theta = new Map<string, number>();
  const count = new Map<string, number>();
  const nodeCount = new Map<string, number>();
  const sessionMovement = new Map<string, number>();
  const trace: Candidate4StabilityTrace[] = [];

  for (let i = 0; i < ordered.length; i += 1) {
    const a = ordered[i];
    const initial = baseline.trace[i];
    if (initial.attemptId !== a.attemptId) throw new Error("Candidate 4 trace order mismatch");
    const before = theta.get(a.domainId) ?? config.initialTheta;
    const nodeKey = key(a.domainId, a.knowledgeNodeId);
    const sessionKey = key(a.domainId, a.sessionId);
    const prior = nodeCount.get(nodeKey) ?? 0;
    const consumed = sessionMovement.get(sessionKey) ?? 0;
    const remaining = Math.max(0, policy.maxAbsPerDomainSession - consumed);
    const nodeFactor = Math.max(policy.nodeRepeatFloor, 1 / (1 + policy.nodeRepeatDecay * prior));
    const common = {
      attemptId: a.attemptId,
      contentReleaseId: a.contentReleaseId,
      domainId: a.domainId,
      knowledgeNodeId: a.knowledgeNodeId,
      sessionId: a.sessionId,
      paramsVersion: `${config.paramsVersion}+${policy.paramsVersion}`,
      context: a.context,
      nodePriorObservations: prior,
      nodeLifetimeMultiplier: r4(nodeFactor),
      sessionAbsRemainingBefore: r4(remaining),
      thetaBefore: r2(before),
    };
    if (initial.status !== "scored") {
      trace.push({
        ...common,
        status: initial.status,
        thetaAfter: r2(before),
        expectedSuccess: null,
        effectiveK: 0,
        rawDelta: 0,
        appliedDelta: 0,
        repeatMultiplier: 0,
        sameNodeMultiplier: 0,
        limitedBySession: false,
      });
      continue;
    }
    const p = candidate4ExpectedSuccess(before, a.difficulty, a.format, a.optionCount, config);
    const k = candidate4EffectiveK(a.context, count.get(a.domainId) ?? 0, config);
    const raw = k * config.importanceWeights[a.importance] * config.formatWeights[a.format] * (Number(a.isCorrect) - p);
    const hint = a.hintUsed ? config.hintMultiplier : 1;
    const retry = (a.attemptNumber ?? 1) > 1 ? config.retryMultiplier : 1;
    const adjusted = raw * initial.repeatMultiplier * initial.sameNodeMultiplier * nodeFactor * hint * retry;
    const perAnswerCapped = clamp(adjusted, -config.maxAbsDelta, config.maxAbsDelta);
    const capped = clamp(perAnswerCapped, -remaining, remaining);
    const after = clamp(before + capped, 0, 1000);
    const effective = after - before;
    theta.set(a.domainId, after);
    count.set(a.domainId, (count.get(a.domainId) ?? 0) + 1);
    nodeCount.set(nodeKey, prior + 1);
    sessionMovement.set(sessionKey, consumed + Math.abs(effective));
    trace.push({
      ...common,
      status: "scored",
      thetaAfter: r2(after),
      expectedSuccess: r4(p),
      effectiveK: r4(k),
      rawDelta: r4(raw),
      appliedDelta: r4(effective),
      repeatMultiplier: initial.repeatMultiplier,
      sameNodeMultiplier: initial.sameNodeMultiplier,
      limitedBySession: Math.abs(perAnswerCapped) - Math.abs(capped) > 1e-8,
    });
  }

  // Reliability is still based on distinct node evidence from Candidate 4.
  // This experiment changes the estimate, NOT the meaning of evidence/reliability.
  const domains: Candidate4Domain[] = baseline.domains.map(d => ({
    ...d,
    masteryScore: r2(theta.get(d.domainId) ?? config.initialTheta),
  }));
  const global = baseline.global === null ? null : {
    ...baseline.global,
    masteryScore: r2(domains.reduce((sum, d) => sum + d.masteryScore, 0) / domains.length),
  };
  return {
    paramsVersion: `${config.paramsVersion}+${policy.paramsVersion}`,
    baseParamsVersion: config.paramsVersion,
    policyParamsVersion: policy.paramsVersion,
    domains,
    global,
    trace,
  };
}
