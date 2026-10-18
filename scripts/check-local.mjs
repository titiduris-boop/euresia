import { spawnSync } from "node:child_process";

const full = process.argv.includes("--full");
const steps = [
  ["TypeScript", "npx", ["tsc", "--noEmit"]],
  ["ESLint", "npm", ["run", "lint"]],
  ["Progression V3", "node", ["scripts/test-culture-g-v3-application.mts"]],
  ["Signalements", "node", ["scripts/test-question-reports-v1.mts"]],
  ["Moteur de missions", "node", ["scripts/test-session-engine-v1.mjs"]],
  ["Routage", "node", ["scripts/test-player-url-routing-v1.mts"]],
  ["Précontrôle authentifié V4.10.11", "node", ["scripts/test-v41011-completion-readiness.mts"]],
  ["Recette lecture seule V4.10.12", "node", ["scripts/test-v41012-readonly-recette.mts"]],
  ["Audit raccordement V4.10.13", "node", ["scripts/test-v41013-handoff-readiness.mts"]],
];
if (full) {
  steps.push(
    ["Catalogue V3", "node", ["scripts/test-culture-g-v3-catalog.mts", "--complete"]],
    ["Diagnostic", "node", ["scripts/test-diagnostic-two-stage-v1-6.mts"]],
    ["Duels", "node", ["scripts/test-duels-ui-v1.mts"]],
    ["Défi du jour", "node", ["scripts/test-daily-challenge-v1.mts"]],
    ["Build Next.js", "npm", ["run", "build"]],
  );
}
let failed = 0;
for (const [label, command, args] of steps) {
  console.log(`\n--- ${label} ---`);
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: process.env,
  });
  if (result.status !== 0) {
    failed++;
    console.error(`ECHEC: ${label} (code ${result.status ?? "unknown"})`);
    // Stop early to avoid wasting time on unrelated failures.
    break;
  }
}
if (failed) {
  console.error("\nValidation locale en échec. Corriger puis relancer avant tout push.");
  process.exitCode = 1;
} else {
  console.log("\nValidation locale terminée : tous les tests sélectionnés sont verts.");
}
