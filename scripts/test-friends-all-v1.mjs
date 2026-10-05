import { spawnSync } from "node:child_process";
for (const file of ["scripts/test-friends-v1.mts", "scripts/test-friends-postgres-v1.mjs"]) {
  const result = spawnSync(process.execPath, [file], { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log("Friends Foundation V1: all local suites passed");
