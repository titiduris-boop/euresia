import { spawnSync } from 'node:child_process';
for (const file of ['scripts/test-duels-v1.mts', 'scripts/test-duels-postgres-v1.mjs']) {
 const result = spawnSync(process.execPath, [file], { stdio: 'inherit' });
 if (result.error) throw result.error;
 if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log('Duels V1: all suites passed');
