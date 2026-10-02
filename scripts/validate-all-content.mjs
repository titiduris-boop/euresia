import { validateContent } from './validate-content.mjs';
import { loadContentCatalog, catalogErrors, countBy } from './content/catalog-v2.mjs';
import { auditQuality } from './content/quality-gates-v2.mjs';

const entries = loadContentCatalog();
const nodes = entries.map(entry => entry.content);
const failures = entries.flatMap(({file, content}) => validateContent(content).map(message => ({file, slug: content.slug, message})));
failures.push(...catalogErrors(nodes));
failures.push(...auditQuality(nodes).issues.filter(issue => issue.severity === 'ERROR' && !['STRUCTURE','CATALOG'].includes(issue.code)));
if (!nodes.length) failures.push({message: 'Empty content catalogue'});
console.log('CONTENT VALIDATION');
console.log(`Knowledge Nodes: ${nodes.length}; Approved: ${nodes.filter(n => n.editorial_review?.status === 'approved').length}; Pending: ${nodes.filter(n => n.editorial_review?.status === 'pending').length}`);
for (const field of ['domain', 'theme', 'difficulty', 'importance', 'knowledge_type']) console.log(`${field}: ${JSON.stringify(countBy(nodes, field))}`);
console.log(`Sources: ${nodes.reduce((sum,n) => sum + (n.sources?.length ?? 0),0)}; Interactions: ${nodes.reduce((sum,n) => sum + (n.interactions?.length ?? 0),0)}`);
for (const failure of failures) console.error(`${failure.file ?? failure.slug}: ${failure.message}`);
console.log(`Errors: ${failures.length}`);
process.exitCode = failures.length ? 1 : 0;
