// Local-only suites, isolated to keep module hooks and transports independent.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const suites = [
  "test-trainable-knowledge-v1.mjs", "test-player-progression-v1.mts", "test-home-v1.mts", "test-rating-history-v1.mts",
  "test-knowledge-v1.mts", "test-brain-v1.mts", "test-progression-hardening-v1.mts",
];
for (const suite of suites) {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL(suite, import.meta.url))], {stdio: "inherit"});
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log(`Player Progression V1: ${suites.length} local suites passed`);
