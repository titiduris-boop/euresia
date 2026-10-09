import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const strictUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function assertFixtureUuidLiteralsV1_6(source, label) {
  let count = 0;
  // Capture UUID-like literals broadly, including missing groups and invalid
  // hexadecimal characters. Do not mistake editorial slugs for identifiers.
  for (const match of source.matchAll(/(['"`])([a-z0-9]{6,}(?:-[a-z0-9]+)+)\1/gi)) {
    const value = match[2];
    if (value.length < 24 || (value.match(/[0-9a-f]/gi) ?? []).length < 16) continue;
    const line = source.slice(0, match.index).split('\n').length;
    if (!strictUuid.test(value)) throw new Error(`${label}:${line} : UUID invalide ${JSON.stringify(value)} (format attendu 8-4-4-4-12)`);
    count++;
  }
  return count;
}

export function checkDiagnosticFixtureUuidsV1_6() {
  const files = ['test-diagnostic-postgres-v1-6.sql', 'test-diagnostic-postgres-v1-6.mjs'];
  let count = 0;
  for (const file of files) count += assertFixtureUuidLiteralsV1_6(readFileSync(new URL(file, import.meta.url), 'utf8'), file);
  if (!count) throw new Error('Aucun UUID détecté dans les fixtures Diagnostic V1.6');
  console.log(`PASS UUID fixtures Diagnostic V1.6 : ${count} occurrences au format 8-4-4-4-12`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) checkDiagnosticFixtureUuidsV1_6();
