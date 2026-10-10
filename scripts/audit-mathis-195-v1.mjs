import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { loadContentCatalog, normalizeText, catalogErrors } from './content/catalog-v2.mjs';
import { validateContent } from './validate-content.mjs';
import { auditQuality } from './content/quality-gates-v2.mjs';
import { gradeShortAnswer } from '../lib/learning/answer-validation-v1.ts';
import { answerVariants } from './content/mathis-195-review-questions-v1.mjs';

// Local Git objects only. Never reads credentials, connects to a database or approves content.
const baseline = 'origin/main';
const reportPath = 'scripts/audits/mathis-195-v1.json';
const rel = file => path.relative(process.cwd(), file).replaceAll('\\', '/');
const git = args => execFileSync('git', args, { encoding: 'utf8' });
const checkoutBranch = git(['branch', '--show-current']).trim();
assert.ok(checkoutBranch === 'content/mathis-195-knowledge-v1' || (process.env.GITHUB_ACTIONS === 'true' && process.env.GITHUB_HEAD_REF === 'content/mathis-195-knowledge-v1'), 'Expected Mathis branch or its PR CI checkout');
const historicalPaths = git(['ls-tree', '-r', '--name-only', baseline, 'content/nodes']).trim().split('\n');
assert.equal(historicalPaths.length, 105, 'Expected the 105 historical nodes on origin/main');
for (const file of historicalPaths) {
  assert.equal(fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n'), git(['show', `${baseline}:${file}`]).replaceAll('\r\n', '\n'), `Historical file changed: ${file}`);
}
const historical = new Set(historicalPaths);
const entries = loadContentCatalog();
const fresh = entries.filter(e => !historical.has(rel(e.file)));
assert.equal(entries.length, 300);
assert.equal(fresh.length, 195);
const nodes = entries.map(e => e.content);
const quality = auditQuality(nodes);
const errors = entries.flatMap(({ file, content }) => validateContent(content).map(message => ({ file: rel(file), slug: content.slug, message })));
errors.push(...catalogErrors(nodes));
errors.push(...quality.issues.filter(i => i.severity === 'ERROR' && !['STRUCTURE', 'CATALOG'].includes(i.code)));
const counts = items => items.reduce((result, item) => { result[item] = (result[item] ?? 0) + 1; return result; }, {});
const summary = { total: entries.length, historical: historical.size, new: fresh.length,
  validationErrors: errors.length, errorsByMessage: counts(errors.map(e => e.message)),
  qualityErrorsByCode: counts(quality.issues.filter(i => i.severity === 'ERROR').map(i => i.code)),
  qualityCounts: quality.counts, technicallyConformant: entries.filter(e => !errors.some(i => i.slug === e.content.slug)).length };
const stopwords = new Set('dans avec pour sont leur leurs cette les des une est que qui par sur plus aux entre comme notamment selon ainsi soit pas ces ses mais'.split(' '));
const words = text => new Set(normalizeText(text).split(' ').filter(w => w.length > 3 && !stopwords.has(w)));
const jaccard = (a, b) => { const u = new Set([...a, ...b]); return u.size ? [...a].filter(w => b.has(w)).length / u.size : 0; };
const freshSlugs = new Set(fresh.map(e => e.content.slug));
const overlaps = [];
for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
  const a = nodes[i], b = nodes[j];
  if ((!freshSlugs.has(a.slug) && !freshSlugs.has(b.slug)) || a.domain !== b.domain) continue;
  const exact = normalizeText(a.core_idea) === normalizeText(b.core_idea);
  const score = Math.max(jaccard(words(a.slug), words(b.slug)), jaccard(words(a.core_idea), words(b.core_idea)));
  if (exact || score >= 0.3) overlaps.push({ slugs: [a.slug, b.slug], kind: exact ? 'exact-core-idea' : 'semantic-candidate', score: Number(score.toFixed(3)), decision: 'Human arbitration required; related facts are not automatically equivalent' });
}
// Editorial reading supplements lexical similarity, including overlaps across domains.
const editorialPairs = [
  ['renaissance-humanisme-imprimerie', 'renaissance-humanisme-redecouverte-antiquite'],
  ['courants-marins-thermohaline', 'circulation-thermohaline-oceanique'],
  ['urbanisation-etalement-urbain', 'urbanisation-geographie-humaine'],
  ['acides-bases-ph-echelle', 'echelle-ph-logarithmique'],
  ['photosynthese-respiration-cellulaire', 'photosynthese-energie-lumineuse'],
  ['cellule-organites-fonctions', 'theorie-cellulaire-unite-vie'],
  ['ondes-electromagnetiques-spectre', 'spectre-electromagnetique-lumiere-visible'],
  ['lois-newton-mouvement', 'troisieme-loi-newton-action-reaction'],
  ['relativite-restreinte-espace-temps', 'vitesse-lumiere-vide'],
  ['thermodynamique-premier-second-principe', 'conservation-energie-transformation'],
  ['thermodynamique-premier-second-principe', 'entropie-seconde-loi-thermodynamique'],
  ['cour-constitutionnelle-conseil-constitutionnel', 'qpc-article-61-1'],
  ['droits-fondamentaux-conventions', 'declaration-universelle-droits-homme'],
  ['droits-fondamentaux-conventions', 'convention-europeenne-droits-homme'],
  ['empire-byzantin-constantinople', 'chute-constantinople-1453'],
  ['adn-genes-chromosomes', 'genes-alleles-heredite'],
  ['energie-puissance-difference', 'force-puissance-vitesse'],
];
for (const slugs of editorialPairs) if (!overlaps.some(o => slugs.every(s => o.slugs.includes(s)))) {
  if (!slugs.every(s => nodes.some(n => n.slug === s))) continue;
  overlaps.push({ slugs, kind: 'editorial-overlap', decision: 'Overlapping scope, not automatically equivalent: compare the evaluated fact before approval' });
}
const sourceFinding = (slug, source) => {
  if (source.url === 'https://www.insee.fr/fr/information/2549709' || source.url === 'https://whc.unesco.org/fr/conventiontexte/') return 'Page and topic checked; remaining editorial claims need a supporting passage';
  if (source.url.includes('/definition/c1350')) return 'Confirmed mismatch: INSEE c1350 describes capital taxes, not real GDP';
  if (source.url.startsWith('https://shop.tate.org.uk/')) return 'Bookshop page: book content and supporting passage still needed';
  if (slug === 'dostoievski-roman-psychologique' && source.url === 'https://www.nobelprize.org/') return 'Generic Nobel homepage labelled Dostoevsky; supplied attribution is not a supporting reference';
  if (slug === 'unesco-protection-patrimoine' && source.url.includes('ich.unesco.org')) return 'Scope mismatch: intangible heritage convention of 2003, not World Heritage convention of 1972';
  const url = new URL(source.url);
  if (url.pathname.split('/').filter(Boolean).length <= 1 || /\/(topics?|books|education|health-information|espace-epargnants)\/?$/i.test(url.pathname)) return 'Generic homepage or topic directory: replace with a precise supporting document';
  return 'Specific-looking supplied URL: existence, title, and supporting passage not yet established';
};
const verifiedScopes = {
  'https://www.insee.fr/fr/information/2549709': 'Opened 2026-10-10: PIB and growth topic confirmed; full editorial claims still require review',
  'https://whc.unesco.org/fr/conventiontexte/': 'Opened 2026-10-10: official 1972 convention text confirmed; other claims still require review',
  'https://shop.tate.org.uk/conceptual-art-in-britain-1964-79/17032.html': 'Opened 2026-10-10: sales page confirmed, book not reviewed',
};
const sourceInventory = fresh.flatMap(({ content: n }) => n.sources.map(s => ({ slug: n.slug, ...s,
  verification: verifiedScopes[s.url] ?? 'Unverified supplied reference; accessed_at is inherited, not a claim of verification by this audit',
  issue: sourceFinding(n.slug, s) })));
const editorialCautions = {
  'atome-noyau-electrons': 'Qualify the presence of neutrons: hydrogen-1 has no neutron. Verify the core idea before approval.',
  'natation-nages-reglementation': 'Distinguish freestyle from crawl: freestyle is a regulatory category, not a mandatory stroke in all events.',
  'montage-langage-cinematographique': 'Review montage parallèle/alterné terminology: traditions differ and the supplied definitions may be reversed.',
  'microbiome-humain-ecosysteme': 'Distinguish microbiome and microbiota; usage varies by source and scientific scope.',
  'scrutin-majoritaire-proportionnel': 'A majoritarian system does not guarantee a clear majority; qualify generalizations with context.',
};
const files = fresh.map(e => ({ file: rel(e.file), slug: e.content.slug, status: e.content.editorial_review.status,
  manualReview: ['Verify factual claims and precise sources', 'Review question scope, distractors and explicit answer variants', ...(editorialCautions[e.content.slug] ? [editorialCautions[e.content.slug]] : []), ...(overlaps.some(o => o.slugs.includes(e.content.slug)) ? ['Arbitrate semantic overlaps'] : [])] }));
let previous = fs.existsSync(reportPath) ? JSON.parse(fs.readFileSync(reportPath, 'utf8')) : null;
const initial = previous?.initial ?? summary;
if (!process.argv.includes('--initial')) {
  for (const { content: n } of fresh) {
    const review = n.editorial_review;
    if (review.status === 'pending') {
      assert.deepEqual(review, { status: 'pending', reviewed_by: null, reviewed_at: null });
    } else {
      assert.equal(review.status, 'approved', n.slug + ': invalid editorial status');
      assert.ok(typeof review.reviewed_by === 'string' && review.reviewed_by.trim().length >= 3,
        n.slug + ': approved review needs identifiable reviewer');
      assert.match(review.reviewed_at, /^\d{4}-\d{2}-\d{2}$/, n.slug + ': approved review needs ISO date');
    }
    assert.deepEqual(n.interactions.map(i => i.type).sort(), ['QCM', 'SHORT_ANSWER', 'TRUE_FALSE']);
    for (const i of n.interactions.filter(i => i.type === 'SHORT_ANSWER')) {
      for (const answer of i.solution.accepted_answers ?? []) assert.equal(gradeShortAnswer(answer, i.solution).isCorrect, true, `${i.slug}: rejected approved variant`);
      assert.equal(gradeShortAnswer('réponse volontairement hors sujet', i.solution).isCorrect, false);
      if (['number', 'date'].includes(i.solution.answer_kind)) {
        const canonical = i.solution.accepted_answers[0];
        const altered = canonical.replace(/\d/, digit => String((Number(digit) + 1) % 10));
        assert.equal(gradeShortAnswer(altered, i.solution).isCorrect, false, `${i.slug}: changed numeric value accepted`);
      }
    }
  }
  for (const { file } of fresh) assert.equal(/[\t ]+$/m.test(fs.readFileSync(file, 'utf8')), false, `Trailing whitespace: ${rel(file)}`);
  assert.equal(errors.length, 0, 'Content still has validation errors');
}
const approvedNew = fresh.filter(e => e.content.editorial_review.status === 'approved').length;
const report = { version: '1.0', baseline, baselineCommit: git(['rev-parse', baseline]).trim(),
  editorialApproval: approvedNew === fresh.length, approvedNew, pendingNew: fresh.length - approvedNew, initial, initialFiles: previous?.initialFiles ?? previous?.files ?? files,
  initialSources: previous?.initialSources ?? previous?.sourcesToVerify ?? sourceInventory,
  current: summary, historicalFilesUnchanged: true, answerVariants, editorialCautions,
  exactDuplicates: overlaps.filter(o => o.kind === 'exact-core-idea'), semanticCandidates: overlaps,
  sourcesToVerify: sourceInventory, files, errors, qualityIssues: quality.issues };
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
const markdown = [
  '# Mathis — lot initial de 195 fiches : préparation éditoriale V1', '',
  `**État éditorial courant : ${approvedNew} approuvées, ${fresh.length - approvedNew} en attente sur ${fresh.length} nouvelles fiches.**`, '',
  `Référence locale : ${baseline} (${report.baselineCommit}). Les 105 fichiers historiques sont inchangés (comparaison Git tenant compte des fins de ligne Windows).`, '',
  `Erreurs initiales : ${initial.validationErrors}. Erreurs actuelles : ${summary.validationErrors}. Fiches techniquement conformes : ${summary.technicallyConformant}/${entries.length}.`, '',
  '## Erreurs initiales par catégorie', '',
  ...Object.entries(initial.errorsByMessage).map(([message, count]) => `- ${count} : ${message}`), '',
  '## Arbitrages sémantiques', '',
  'Candidats lexicaux et rapprochements issus de la lecture. Liste de vigilance, pas une preuve exhaustive d’équivalence. Aucun regroupement ni suppression automatique.', '',
  ...overlaps.map(o => `- ${o.slugs.join(' / ')} (${o.kind})`), '',
  '## Réserves factuelles prioritaires', '',
  ...Object.entries(editorialCautions).map(([slug, reason]) => `- ${slug} : ${reason}`), '',
  '## Sources et variantes', '',
  'Le JSON associé inventorie chaque référence, distingue les pages génériques, les pages commerciales, les écarts de périmètre et les rares pages effectivement consultées. Les dates accessed_at héritées ne constituent pas une vérification.', '',
  'La référence INSEE c1350, qui décrit les impôts en capital, a été remplacée dans la seule nouvelle fiche concernée par https://www.insee.fr/fr/information/2549709 (consultée le 2026-10-10).', '',
  'Les variantes explicites sont documentées dans answerVariants. Aucune tolérance de faute n’est activée automatiquement pour des fiches non revues. Les nombres, dates et noms conservent leurs protections V1.6.', '',
  `## Liste des ${fresh.length} fiches à relire / fichiers préparés`, '',
  ...files.map(f => `- ${f.file} — ${fresh.find(e => rel(e.file) === f.file)?.content.editorial_review.status ?? 'unknown'}`), '',
].join('\n');
fs.writeFileSync('scripts/audits/mathis-195-v1.md', markdown);
console.log(JSON.stringify({ ...summary, semanticCandidates: overlaps.length, suppliedSourcesToVerify: sourceInventory.length, report: reportPath }, null, 2));
