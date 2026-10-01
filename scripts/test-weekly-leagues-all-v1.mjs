import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
for (const name of ['test-weekly-league-hook-v1.mts','test-weekly-league-ui-v1.mts','test-weekly-leagues-postgres-v1.mjs']) {
  const result = spawnSync(process.execPath,[fileURLToPath(new URL(name,import.meta.url))],{stdio:'inherit'});
  if(result.error) throw result.error;
  if(result.status!==0) process.exit(result.status??1);
}
console.log('Weekly Leagues V1: all local suites passed (including real PostgreSQL)');
