// Each suite runs in its own process so module hooks and mocks stay isolated.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const suites = [
  ["test-session-planner-v1.mts", "--strict"],
  ["test-domain-rating-trust-v1.mts"],
  ["test-session-variety-v1.mts"],
  ["test-express-session-presentation.mts"],
  ["test-mission-xp-eligibility-v1.mts"],
  ["test-express-session-rewards-v1.mts"],
  ["test-session-calibration-v1.mts"],
  ["test-session-lifecycle-v1.mts"],
  ["test-session-duration-v1.mts"],
  ["test-session-ui-audit-v1.mts"],
];
for (const [name, ...args] of suites) {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL(name, import.meta.url)), ...args], { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log(`Session Engine V1: ${suites.length} local suites passed`);
