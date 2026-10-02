import fs from 'node:fs';
import path from 'node:path';
import { auditQuality } from './quality-gates-v2.mjs';
import { buildFactorySteps, buildLearningCardPayload, editorialErrors } from './mission-factory-v1.mjs';
import { validateContent } from '../validate-content.mjs';

const ordered = nodes => [...nodes].sort((a, b) => a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0);
export const wordCount = value => String(value ?? '').match(/[\p{L}\p{N}]+(?:['’.,-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
const round = value => Math.round(value * 10) / 10;
export function distribution(values) {
  const sorted = [...values].sort((a, b) => a - b);
  if (!sorted.length) return null;
  const percentile = fraction => sorted[Math.ceil(sorted.length * fraction) - 1];
  const middle = Math.floor(sorted.length / 2);
  return { min: sorted[0], median: sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) * 50) / 100,
    p75: percentile(0.75), p90: percentile(0.9), max: sorted.at(-1) };
}

export function pendingReview(nodes) {
  const quality = auditQuality(nodes);
  return { version: '1.0', notice: 'Local human review only. Validation is not factual verification or approval.',
    pending: ordered(nodes.filter(n => n.editorial_review?.status === 'pending')).map(n => ({
      slug: n.slug, title: n.title, domain: n.domain, difficulty: n.difficulty, importance: n.importance,
      status: 'pending', trainable: false, coreIdea: n.core_idea, keyPoints: n.key_points,
      explanation: n.explanation, context: n.context, whyItMatters: n.why_it_matters,
      memoryHook: n.memory_hook ?? null, misconception: n.common_misconception ?? null,
      connections: n.connections ?? [], sources: n.sources, interactions: n.interactions,
      findings: quality.issues.filter(issue => issue.slug === n.slug),
    })) };
}

// These are analytical assumptions, never measured player behavior.
export const DURATION_SCENARIOS = {
  FAST: { wordsPerMinute: 220, reflectionSecondsPerInteraction: 6 },
  NORMAL: { wordsPerMinute: 200, reflectionSecondsPerInteraction: 10 },
  SLOW: { wordsPerMinute: 180, reflectionSecondsPerInteraction: 15 },
};
export function auditMissionDuration(nodes) {
  const rows = ordered(nodes.filter(n => n.editorial_review?.status === 'approved')).map(n => {
    const words = { title: wordCount(n.title), coreIdea: wordCount(n.core_idea),
      keyPoints: (n.key_points ?? []).reduce((sum, p) => sum + wordCount(p), 0),
      explanation: wordCount(n.explanation), context: wordCount(n.context), whyItMatters: wordCount(n.why_it_matters),
      misconception: wordCount(n.common_misconception?.claim) + wordCount(n.common_misconception?.correction),
      memoryHook: wordCount(n.memory_hook) };
    const discoveryWords = Object.values(words).reduce((sum, count) => sum + count, 0);
    const interactions = (n.interactions ?? []).map(i => ({ slug: i.slug, type: i.type,
      promptWords: wordCount(i.prompt), promptCharacters: i.prompt.length,
      optionsWords: (i.options ?? []).reduce((sum, o) => sum + wordCount(o.text), 0),
      correctionWords: wordCount(i.correction) }));
    const interactionReadingWords = interactions.reduce((sum, i) => sum + i.promptWords + i.optionsWords + i.correctionWords, 0);
    const scenarios = Object.fromEntries(Object.entries(DURATION_SCENARIOS).map(([name, scenario]) => {
      const readingSeconds = (discoveryWords + interactionReadingWords) * 60 / scenario.wordsPerMinute;
      const interactionBudgetSeconds = interactions.length * scenario.reflectionSecondsPerInteraction;
      return [name, { readingSeconds: round(readingSeconds), interactionBudgetSeconds, totalSeconds: round(readingSeconds + interactionBudgetSeconds) }];
    }));
    return { slug: n.slug, words, discoveryWords, interactions, interactionReadingWords,
      estimated_duration_seconds: 60, durationOrigin: 'Local sync-missions.mjs desiredMission constant; remote value not queried', scenarios };
  });
  const sorted = rows.map(r => r.discoveryWords).sort((a, b) => a - b);
  const q1 = sorted.length ? sorted[Math.ceil(sorted.length * 0.25) - 1] : 0;
  const q3 = sorted.length ? sorted[Math.ceil(sorted.length * 0.75) - 1] : 0;
  const fences = { lower: q1 - 1.5 * (q3 - q1), upper: q3 + 1.5 * (q3 - q1) };
  const byLength = [...rows].sort((a, b) => a.discoveryWords - b.discoveryWords || (a.slug < b.slug ? -1 : 1));
  const brief = r => ({ slug: r.slug, discoveryWords: r.discoveryWords, normalSeconds: r.scenarios.NORMAL.totalSeconds });
  return { version: '2.0', analyticalOnly: true, assumptions: {
    scenarios: DURATION_SCENARIOS, reading: 'Discovery including title, prompts, all QCM options and full corrections; body alias counted once; UI labels excluded.',
    words: 'Unicode letter/number tokens; internal apostrophe, hyphen and decimal separator retained.',
    exclusions: 'Navigation, typing, network latency, rereading and breaks not modelled. Corrections may only be glanced at; this is not observed behavior.',
    percentiles: 'Nearest rank; median is the mean of the two middle values for even samples.',
    outliers: 'Discovery word counts outside Q1 - 1.5 IQR / Q3 + 1.5 IQR; short and long extremes listed separately.',
  }, approved: rows.length, discoveryWords: distribution(rows.map(r => r.discoveryWords)),
    wordDistribution: Object.fromEntries([[0,149],[150,199],[200,249],[250,299],[300,null]].map(([lo, hi]) => [hi === null ? `${lo}+` : `${lo}-${hi}`, rows.filter(r => r.discoveryWords >= lo && (hi === null || r.discoveryWords <= hi)).length])),
    scenarioSeconds: Object.fromEntries(Object.keys(DURATION_SCENARIOS).map(name => [name, distribution(rows.map(r => r.scenarios[name].totalSeconds))])),
    above60: Object.fromEntries(Object.keys(DURATION_SCENARIOS).map(name => [name, rows.filter(r => r.scenarios[name].totalSeconds > 60).length])),
    outlierFences: fences, outliers: rows.filter(r => r.discoveryWords < fences.lower || r.discoveryWords > fences.upper).map(brief),
    shortest: byLength.slice(0, 5).map(brief), longest: byLength.slice(-5).reverse().map(brief), rows };
}

export function alphaReadiness(nodes) {
  const quality = auditQuality(nodes);
  const approved = ordered(nodes.filter(n => n.editorial_review?.status === 'approved'));
  const pending = ordered(nodes.filter(n => n.editorial_review?.status === 'pending'));
  const failures = quality.issues.filter(i => i.severity === 'ERROR').map(i => `${i.slug}: ${i.code}: ${i.message}`);
  if (approved.length < 50) failures.push('At least 50 approved Nodes required');
  if (nodes.length > 60) failures.push('24F catalogue ceiling: 60 Nodes');
  const allowed = ['kind', 'title', 'coreIdea', 'keyPoints', 'explanation', 'context', 'whyItMatters', 'body', 'memoryHook', 'misconception', 'diagram'];
  let validLearningCards = 0;
  let pendingTrainable = 0;
  for (const node of approved) {
    try {
      const payload = buildLearningCardPayload(node);
      if (payload.kind !== 'learning_card_v2' || Object.keys(payload).some(key => !allowed.includes(key))
        || (payload.misconception && Object.keys(payload.misconception).sort().join(',') !== 'claim,correction')) throw new Error('Invalid public V2 allowlist');
      const interactions = node.interactions.map(i => ({ id: i.slug, slug: i.slug }));
      buildFactorySteps(node, interactions);
      validLearningCards++;
    } catch (error) { failures.push(`${node.slug}: Learning Card / Factory: ${error.message}`); }
  }
  for (const node of pending) {
    if (!editorialErrors(node).includes('Editorial review is not approved')) failures.push(`${node.slug}: Pending publication guard failed`);
    try {
      buildFactorySteps(node, node.interactions.map(i => ({ id: i.slug, slug: i.slug })));
      pendingTrainable++;
      failures.push(`${node.slug}: Pending accepted by Factory`);
    } catch { /* Expected: pending cannot become trainable. */ }
  }
  const duration = auditMissionDuration(nodes);
  const warningCodes = Object.fromEntries([...new Set(quality.issues.filter(i => i.severity === 'WARNING').map(i => i.code))].sort().map(code => [code, quality.issues.filter(i => i.severity === 'WARNING' && i.code === code).length]));
  return { version: '1.0', result: failures.length ? 'FAIL' : 'PASS', catalogue: nodes.length,
    approved: approved.length, pending: pending.length, invalid: nodes.filter(n => validateContent(n).length).length,
    interactions: nodes.reduce((sum, n) => sum + (n.interactions?.length ?? 0), 0),
    approvedInteractions: approved.reduce((sum, n) => sum + (n.interactions?.length ?? 0), 0),
    sources: nodes.reduce((sum, n) => sum + (n.sources?.length ?? 0), 0),
    sourceVerification: 'Structure only; factual verification and approval remain human.',
    validLearningCards, pendingTrainable, pendingSlugs: pending.map(n => n.slug),
    hardErrors: quality.counts.ERROR, approvedHardErrors: quality.approvedHardErrors,
    warnings: quality.counts.WARNING, warningCodes,
    duration: { executable: true, analyticalOnly: true, discoveryWords: duration.discoveryWords, scenarioSeconds: duration.scenarioSeconds, outliers: duration.outliers },
    failures: [...new Set(failures)].sort() };
}

export function writeExplicitJson(report, args = process.argv.slice(2)) {
  if (!args.length) return;
  if (args.length !== 2 || args[0] !== '--json' || !args[1] || args[1].startsWith('--')) throw new Error('Usage: [--json <report-path>]');
  const destination = path.resolve(args[1]);
  const catalogueRoot = path.resolve('content/nodes');
  if (destination === catalogueRoot || destination.startsWith(catalogueRoot + path.sep)) throw new Error('Report cannot overwrite editorial Nodes');
  fs.writeFileSync(destination, JSON.stringify(report, null, 2) + '\n');
}
