import { validateContent } from '../validate-content.mjs';
import { catalogErrors, countBy, normalizeText } from './catalog-v2.mjs';

const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const placeholder = /\b(?:todo|tbd|lorem ipsum|placeholder|a completer|source a verifier)\b/i;
const textFields = ['title', 'core_idea', 'explanation', 'context', 'why_it_matters', 'memory_hook'];
const words = value => new Set(normalizeText(value).split(' ').filter(word => word.length > 3));
function similarity(a, b) {
  const left = words(a), right = words(b);
  const union = new Set([...left, ...right]);
  return union.size ? [...left].filter(word => right.has(word)).length / union.size : 0;
}

// Mirror app/api/attempts/route.ts without changing the frozen runtime.
export const normalizeRuntimeAnswer = value => value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

export function classifyAcceptedAnswers(answers) {
  const seen = new Map();
  const technicalDuplicates = [];
  const retained = [];
  for (const answer of answers) {
    const key = normalizeRuntimeAnswer(answer);
    if (seen.has(key)) technicalDuplicates.push({ retained: seen.get(key), redundant: answer });
    else { seen.set(key, answer); retained.push(answer); }
  }
  const linguisticVariants = [];
  for (let i = 0; i < retained.length; i++) for (let j = i + 1; j < retained.length; j++) {
    if (normalizeText(retained[i]) === normalizeText(retained[j])) linguisticVariants.push([retained[i], retained[j]]);
  }
  return { technicalDuplicates, linguisticVariants };
}

// Stable ordering and no wall clock, network, mutation or approval side effects.
export function auditQuality(nodes) {
  const issues = [];
  const add = (node, severity, code, message, relatedSlug) => issues.push({
    slug: node.slug ?? '(missing)', status: node.editorial_review?.status ?? 'unknown',
    severity, code, message, ...(relatedSlug ? { relatedSlug } : {}),
  });
  const ordered = [...nodes].sort((a,b) => compare(a.slug ?? '', b.slug ?? '') || compare(JSON.stringify(a),JSON.stringify(b)));
  for (const node of ordered) {
    for (const error of validateContent(node)) add(node, 'ERROR', 'STRUCTURE', error);
    if (!Array.isArray(node.interactions) || node.interactions.length !== 3) add(node, 'ERROR', 'INTERACTION_COUNT', 'Exactly three editorial interactions required');
    if (node.schema_version === '2.0' && !Array.isArray(node.key_points)) add(node, 'ERROR', 'KEY_POINTS_REQUIRED', 'Complete V2 content requires 3–4 key points, including pending');
    const texts = [...textFields.map(field => node[field]), ...(Array.isArray(node.key_points) ? node.key_points : []), node.common_misconception?.claim, node.common_misconception?.correction];
    if (texts.some(value => typeof value === 'string' && placeholder.test(normalizeText(value)))) add(node, 'ERROR', 'PLACEHOLDER', 'Unfinished editorial placeholder');
    for (const source of Array.isArray(node.sources) ? node.sources : []) {
      try {
        const host = new URL(source.url).hostname.toLowerCase();
        if (/^(?:localhost|127\.0\.0\.1)$/.test(host) || /(?:^|\.)(?:example\.(?:com|org|net)|invalid|test)$/.test(host)) add(node, 'ERROR', 'SOURCE_PLACEHOLDER', 'Source URL is a local or reserved example address');
      } catch { /* Canonical structural validator reports malformed URLs. */ }
    }
    const prompts = new Set();
    for (const interaction of Array.isArray(node.interactions) ? node.interactions : []) {
      const prompt = normalizeText(interaction.prompt);
      if (prompts.has(prompt)) add(node, 'ERROR', 'REPEATED_PROMPT', 'Interactions repeat the same normalized prompt');
      prompts.add(prompt);
      if ([interaction.prompt, interaction.correction].some(value => typeof value === 'string' && placeholder.test(normalizeText(value)))) add(node, 'ERROR', 'PLACEHOLDER', 'Unfinished interaction placeholder');
      if (interaction.type === 'QCM' && Array.isArray(interaction.options)) {
        const options = interaction.options.map(option => normalizeText(option?.text));
        if (new Set(options).size !== options.length) add(node, 'ERROR', 'DUPLICATE_OPTIONS', 'QCM options repeat after normalization');
      }
      if (interaction.type === 'SHORT_ANSWER' && Array.isArray(interaction.solution?.accepted_answers)) {
        const { technicalDuplicates, linguisticVariants } = classifyAcceptedAnswers(interaction.solution.accepted_answers);
        if (technicalDuplicates.length) add(node, 'WARNING', 'REDUNDANT_ANSWERS', `${interaction.slug}: duplicates under runtime normalization: ${JSON.stringify(technicalDuplicates)}`);
        if (linguisticVariants.length) add(node, 'INFO', 'ACCEPTED_LINGUISTIC_VARIANTS', `${interaction.slug}: distinct runtime spellings intentionally accepted: ${JSON.stringify(linguisticVariants)}`);
      }
    }
    if (Array.isArray(node.key_points) && node.key_points.some(point => typeof point === 'string' && point.length > 240)) add(node, 'WARNING', 'LONG_KEY_POINT', 'A key point exceeds 240 characters');
    if (typeof node.explanation === 'string' && node.explanation.length > 1800) add(node, 'WARNING', 'LONG_EXPLANATION', 'Explanation exceeds 1800 characters; review mobile reading load');
    if (!node.common_misconception) add(node, 'INFO', 'NO_MISCONCEPTION', 'Optional misconception absent; do not invent one');
    if (!node.memory_hook) add(node, 'INFO', 'NO_MEMORY_HOOK', 'Optional memory hook absent');
    add(node, 'INFO', 'HUMAN_FACT_CHECK', 'Source URLs and automated checks do not establish factual accuracy or approval');
  }
  for (const issue of catalogErrors(ordered)) {
    const node = ordered.find(node => node.slug === issue.slug);
    add(node, 'ERROR', 'CATALOG', issue.message);
  }
  for (let i = 0; i < ordered.length; i++) for (let j = i + 1; j < ordered.length; j++) {
    const a = ordered[i], b = ordered[j];
    if (a.slug === b.slug) continue;
    const sameTitle = normalizeText(a.title) && normalizeText(a.title) === normalizeText(b.title);
    const sameIdea = normalizeText(a.core_idea) && normalizeText(a.core_idea) === normalizeText(b.core_idea);
    if (sameTitle || sameIdea || (a.domain === b.domain && similarity(a.core_idea, b.core_idea) >= 0.75)) {
      add(a, 'WARNING', 'PROBABLE_DUPLICATE', 'Possible overlapping knowledge; requires human review, never automatic merge', b.slug);
      add(b, 'WARNING', 'PROBABLE_DUPLICATE', 'Possible overlapping knowledge; requires human review, never automatic merge', a.slug);
    }
  }
  const severityOrder = { ERROR: 0, WARNING: 1, INFO: 2 };
  issues.sort((a,b) => compare(a.slug,b.slug) || severityOrder[a.severity] - severityOrder[b.severity] || compare(a.code,b.code) || compare(a.relatedSlug ?? '',b.relatedSlug ?? '') || compare(a.message,b.message));
  return {
    version: '2.0', nodes: nodes.length, approved: nodes.filter(n => n.editorial_review?.status === 'approved').length,
    pending: nodes.filter(n => n.editorial_review?.status === 'pending').length,
    domains: countBy(nodes,'domain'), counts: Object.fromEntries(['ERROR','WARNING','INFO'].map(severity => [severity,issues.filter(i => i.severity === severity).length])),
    approvedHardErrors: issues.filter(i => i.severity === 'ERROR' && i.status === 'approved').length,
    issues,
  };
}

export function renderQualityReport(report) {
  const safe = value => String(value).replaceAll('|','\\|').replaceAll('\n',' ');
  return [
    '# Editorial Quality Report V2', '',
    `Nodes: ${report.nodes}; approved: ${report.approved}; pending: ${report.pending}.`,
    `ERROR: ${report.counts.ERROR}; WARNING: ${report.counts.WARNING}; INFO: ${report.counts.INFO}.`,
    `Approved hard errors: ${report.approvedHardErrors}.`, '',
    'Deterministic local audit. No factual verification, approval, import or sync.', '',
    '| Domain | Nodes |', '| --- | ---: |',
    ...Object.entries(report.domains).map(([domain,count]) => `| ${safe(domain)} | ${count} |`), '',
    '| Severity | Node | Rule | Related node | Finding |', '| --- | --- | --- | --- | --- |',
    ...report.issues.map(i => `| ${i.severity} | ${safe(i.slug)} | ${i.code} | ${safe(i.relatedSlug ?? '')} | ${safe(i.message)} |`), '',
  ].join('\n');
}
