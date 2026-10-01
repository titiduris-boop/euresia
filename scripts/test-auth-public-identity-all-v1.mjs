import { spawnSync } from "node:child_process";
for (const file of ["scripts/test-auth-public-identity-v1.mts", "scripts/test-auth-routes-v1.mts", "scripts/test-auth-public-identity-postgres-v1.mjs"]) {
  const result = spawnSync(process.execPath, [file], { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log("Auth & Public Identity V1: all local suites passed");
