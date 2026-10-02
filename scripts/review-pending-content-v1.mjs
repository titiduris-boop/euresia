import { loadContentCatalog } from './content/catalog-v2.mjs';
import { pendingReview, writeExplicitJson } from './content/alpha-hardening-v1.mjs';
const report = pendingReview(loadContentCatalog().map(entry => entry.content));
writeExplicitJson(report);
console.log(`PENDING HUMAN REVIEW V1 — ${report.pending.length} Nodes\n${report.notice}`);
for (const node of report.pending) {
  console.log(`\n${node.slug} — ${node.title}\n${node.domain}; difficulty ${node.difficulty}; importance ${node.importance}; pending; non-trainable`);
  for (const field of ['coreIdea', 'keyPoints', 'explanation', 'context', 'whyItMatters', 'memoryHook', 'misconception', 'connections', 'sources', 'interactions', 'findings']) {
    console.log(`${field}: ${JSON.stringify(node[field], null, 2)}`);
  }
}
