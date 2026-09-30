import assert from "node:assert/strict";
import { isMissionCompletionXpEligibleV1 } from "../lib/gamification/mission-xp-eligibility-v1.ts";

const completedAt = "2026-09-30T12:00:00.000Z";
const cases = [
  ["First completion", null, true],
  ["Same mission a few hours later", "2026-09-30T10:00:00Z", false],
  ["24h minus 1ms", "2026-09-29T12:00:00.001Z", false],
  ["Exactly 24h", "2026-09-29T12:00:00.000Z", true],
  ["24h plus 1ms", "2026-09-29T11:59:59.999Z", true],
  ["Same timestamp", completedAt, false],
] as const;
for (const [name, previousCompletedAt, expected] of cases) {
  assert.equal(isMissionCompletionXpEligibleV1({ completedAt, previousCompletedAt }), expected);
  console.log(`✅ ${name}`);
}
assert.equal(isMissionCompletionXpEligibleV1({ completedAt, previousCompletedAt: completedAt, alreadyAwarded: true }), true);
assert.throws(() => isMissionCompletionXpEligibleV1({ completedAt: "invalid", previousCompletedAt: null }));
assert.throws(() => isMissionCompletionXpEligibleV1({ completedAt, previousCompletedAt: "invalid" }));
console.log("✅ Existing award survives retries; invalid dates are rejected");
