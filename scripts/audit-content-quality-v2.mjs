import fs from 'node:fs';
import { loadContentCatalog } from './content/catalog-v2.mjs';
import { auditQuality, renderQualityReport } from './content/quality-gates-v2.mjs';
const args = new Set(process.argv.slice(2));
if ([...args].some(arg => !['--report','--check'].includes(arg))) throw new Error('Usage: node scripts/audit-content-quality-v2.mjs [--check] [--report]');
const report = auditQuality(loadContentCatalog().map(entry => entry.content));
if (args.has('--report')) {
  fs.mkdirSync('reports',{recursive:true});
  fs.writeFileSync('reports/content-quality-v2.json',JSON.stringify(report,null,2)+'\n');
  fs.writeFileSync('reports/content-quality-v2.md',renderQualityReport(report));
}
console.log(`Quality V2: ${report.nodes} Nodes; ${report.counts.ERROR} ERROR / ${report.counts.WARNING} WARNING / ${report.counts.INFO} INFO; approved hard errors: ${report.approvedHardErrors}`);
for (const issue of report.issues.filter(i => i.severity === 'ERROR')) console.error(`${issue.slug}: ${issue.code}: ${issue.message}`);
process.exitCode = report.counts.ERROR ? 1 : 0;
