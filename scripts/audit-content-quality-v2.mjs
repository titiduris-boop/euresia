import fs from "node:fs";
import path from "node:path";
import { loadContentCatalog } from "./content/catalog-v2.mjs";
import { auditQuality, renderQualityReport } from "./content/quality-gates-v2.mjs";

const argv = process.argv.slice(2);
let check = false;
let jsonPath;
let markdownPath;

for (let index = 0; index < argv.length; index += 1) {
  const arg = argv[index];
  if (arg === "--check") {
    check = true;
    continue;
  }
  if (arg === "--json" || arg === "--markdown") {
    const outputPath = argv[index + 1];
    if (!outputPath || outputPath.startsWith("--")) {
      throw new Error(`Missing path after ${arg}`);
    }
    if (arg === "--json") jsonPath = outputPath;
    else markdownPath = outputPath;
    index += 1;
    continue;
  }
  throw new Error(
    "Usage: node scripts/audit-content-quality-v2.mjs [--check] [--json <path>] [--markdown <path>]",
  );
}

const report = auditQuality(loadContentCatalog().map(entry => entry.content));

function writeOutput(filePath, content) {
  const absolutePath = path.resolve(filePath);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  fs.writeFileSync(absolutePath, content);
}

if (jsonPath) writeOutput(jsonPath, JSON.stringify(report, null, 2) + "\n");
if (markdownPath) writeOutput(markdownPath, renderQualityReport(report));

console.log(
  `Quality V2: ${report.nodes} Nodes; ${report.counts.ERROR} ERROR / ${report.counts.WARNING} WARNING / ${report.counts.INFO} INFO; approved hard errors: ${report.approvedHardErrors}`,
);
for (const issue of report.issues.filter(issue => issue.severity === "ERROR")) {
  console.error(`${issue.slug}: ${issue.code}: ${issue.message}`);
}

if (check && report.counts.ERROR > 0) process.exitCode = 1;
