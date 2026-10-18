// Isolated design simulation only. No import from application runtime, no DB.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { trustedDomainRatingV1 } from '../lib/learning/domain-rating-trust-v1.ts';
import { ratingToTargetDifficultyV1 } from '../lib/learning/session-planner-v1.ts';
const p = JSON.parse(fs.readFileSync('docs/editorial/v3/POLITIQUE_ADAPTATIVE_PROPOSEE.json', 'utf8'));
assert.equal(p.status, 'DESIGN_PROPOSAL_NOT_CONNECTED_TO_RUNTIME');
assert.equal(p.writes_to_rating, false);
assert.deepEqual(p.anchors.map((a: number) => ratingToTargetDifficultyV1(a)), [1, 2, 3, 4, 5]);
const established = { rating: 900, confidence: 0.65, evidenceCount: 8, estimateStatus: 'established' as const };
assert.equal(trustedDomainRatingV1(established), 900);
for (const changed of [{ confidence: 0.649 }, { evidenceCount: 7 }, { estimateStatus: 'initial_estimate' as const },
  { rating: NaN }, { rating: null }, { rating: '' }]) {
  assert.equal(trustedDomainRatingV1({ ...established, ...changed }), null);
}
function simulate(domain: typeof established, previous: number, recent: boolean[], offset: number) {
  const trusted = trustedDomainRatingV1(domain);
  const cycle = trusted === null ? p.untrusted_domain_cycle : p.cycles_by_nearest_anchor[ratingToTargetDifficultyV1(trusted)];
  const planned = cycle[offset % cycle.length];
  const fails = recent.slice(-p.failure_window).filter(a => !a).length;
  return Math.max(1, Math.min(planned, previous + p.max_upward_step) -
    (fails >= p.failures_for_temporary_easing ? p.temporary_easing_levels : 0));
}
const snapshot = structuredClone(established);
// Expertise in one domain does not substitute for an untrusted other domain.
const novice = { ...established, confidence: 0.2, evidenceCount: 1 };
for (let offset = 0; offset < 12; offset++) assert.ok(simulate(novice, 5, [true, true, true], offset) <= 2);
assert.equal(simulate(established, 1, [true, true, true], 2), 2, 'No jump directly from 1 to 5');
assert.equal(simulate(established, 4, [true, true, true], 2), 5, 'Established expert challenge remains available');
assert.equal(simulate(established, 4, [false, false, true], 2), 4, 'Temporary easing');
assert.deepEqual(established, snapshot, 'No KR mutation while easing');
assert.equal(p.duel_duration_seconds, 20); assert.equal(p.duel_shared_plan_required, true);
assert.equal(p.initial_diagnostic_max_level, 2);
console.log('V3 progression DESIGN simulation PASS: current trust boundaries, per-domain fallback, gradual rise, temporary easing, unchanged KR');
