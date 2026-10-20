// Execute the GitHub Actions release checks using the existing free Vercel build runner.
// This verifies BOTH the live V3 catalogue contract and historical V1 fixtures.
// The two fixture modes isolate synthetic in-memory data from production flags;
// they never change Vercel settings, Supabase data, or production players.
import { spawnSync } from "node:child_process";
const suites = [
  {
    "path": "scripts/test-culture-g-v3-catalog.mts",
    "args": [
      "--complete"
    ],
    "mode": "v3"
  },
  {
    "path": "scripts/test-culture-g-v3-staging.mts",
    "mode": "v3"
  },
  {
    "path": "scripts/test-culture-g-v3-application.mts",
    "mode": "v3"
  },
  {
    "path": "scripts/test-public-path-policy-v1.mts",
    "mode": "default"
  },
  {
    "path": "scripts/test-player-url-routing-v1.mts",
    "mode": "default"
  },
  {
    "path": "scripts/test-auth-public-identity-v1.mts",
    "mode": "default"
  },
  {
    "path": "scripts/test-auth-routes-v1.mts",
    "mode": "default"
  },
  {
    "path": "scripts/test-daily-challenge-leaderboard-v1-3.mts",
    "mode": "default"
  },
  {
    "path": "scripts/test-session-candidates-batching-v1.mts",
    "mode": "legacy"
  },
  {
    "path": "scripts/audit-trainable-knowledge-v1.mjs",
    "mode": "legacy"
  },
  {
    "path": "scripts/test-trainable-knowledge-v1.mjs",
    "mode": "legacy"
  },
  {
    "path": "scripts/test-session-lifecycle-v1.mts",
    "mode": "legacy"
  },
  {
    "path": "scripts/test-express-fluidity-v1.mts",
    "mode": "default"
  },
  {
    "path": "scripts/test-global-performance-v1.mts",
    "mode": "default"
  },
  {
    "path": "scripts/test-public-session-catalog-v1.mts",
    "mode": "default"
  },
  {
    "path": "scripts/test-v413-bounded-shadow-read.mts",
    "mode": "default"
  },
  {
    "path": "scripts/test-mission-gameplay-v2.mts",
    "mode": "legacy"
  },
  {
    "path": "scripts/test-review-session-v1.mts",
    "mode": "legacy"
  },
  {
    "path": "scripts/test-brain-v1.mts",
    "mode": "legacy"
  },
  {
    "path": "scripts/test-player-progression-v1.mts",
    "mode": "legacy"
  },
  {
    "path": "scripts/test-social-ui-v2.mts",
    "mode": "legacy"
  },
  {
    "path": "scripts/test-daily-challenge-v1.mts",
    "mode": "legacy"
  },
  {
    "path": "scripts/test-content-versions-v2.mts",
    "mode": "legacy"
  }
];
// Validate the SQL-focused release harness JavaScript syntax without Docker.
 // Integration SQL and concurrency assertions still run on isolated PostgreSQL only.
for (const file of ["scripts/qa-v415-release-local.mjs",
 "scripts/verify-v415-backup-local.mjs","scripts/test-content-versions-postgres-v2.mjs","scripts/test-diagnostic-postgres-v1-6.mjs","scripts/test-daily-challenge-postgres-v1.mjs","scripts/test-duels-postgres-v1.mjs","scripts/test-reward-events-postgres-v1.mjs","scripts/test-auth-public-identity-postgres-v1.mjs","scripts/test-friends-postgres-v1.mjs","scripts/test-weekly-leagues-postgres-v1.mjs","scripts/test-rc1-mission-postgres-v1.mjs"]) {
  const check = spawnSync(process.execPath, ["--check", file], {cwd:process.cwd(),stdio:"inherit",timeout:15000});
  if(check.error || check.status!==0) {
    console.error("FAIL FREE-CI JS syntax",file,check.error?.message ?? check.status);
    process.exit(1);
  }
}
console.log("PASS FREE-CI: release PostgreSQL runner JS syntax (10 files).");

for (const [index, test] of suites.entries()) {
  const env = { ...process.env };
  if (test.mode === "legacy") {
    env.CONTENT_CATALOG_V3 = "0";
    env.CONTENT_VERSIONING_V2 = "0";
    env.V415_OFFICIAL_SCORING_V4 = "0";
  } else if (test.mode === "v3") {
    env.CONTENT_CATALOG_V3 = "1";
    env.CONTENT_VERSIONING_V2 = "1";
    env.V415_OFFICIAL_SCORING_V4 = "0";
  }
  console.log(`[FREE-CI ${index + 1}/${suites.length}] ${test.mode}: ${test.path}`);
  const child = spawnSync(process.execPath, [test.path, ...(test.args ?? [])], {
    cwd: process.cwd(), env, stdio: "inherit", timeout: 120_000,
  });
  if (child.error || child.status !== 0) {
    console.error(`FAIL FREE-CI ${test.path}`, child.error?.message ?? `exit ${child.status}`);
    process.exit(1);
  }
}
console.log(`PASS FREE-CI: ${suites.length} checks including real V3 fixtures, historical missions, authentication and gameplay. PostgreSQL integration and authenticated E2E remain separately required.`);
