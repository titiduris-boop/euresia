import { loadContentCatalog } from './content/catalog-v2.mjs';
import { auditMissionDuration, writeExplicitJson } from './content/alpha-hardening-v1.mjs';
const report = auditMissionDuration(loadContentCatalog().map(entry => entry.content));
writeExplicitJson(report);
console.log('MISSION DURATION AUDIT V2 — analytical estimates, not observed behavior');
console.log(JSON.stringify({ ...report, rows: undefined }, null, 2));
for (const row of report.rows) console.log(JSON.stringify(row));
