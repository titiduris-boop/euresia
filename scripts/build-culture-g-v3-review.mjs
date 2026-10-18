// Offline review index. It records pending decisions; it never approves or imports them.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const root = 'docs/editorial/v3';
const resumeCommit = 'ed7daa7f5f3e506fbe5ae6a87331820b3f6fb2f5';
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const sha = value => createHash('sha256').update(value).digest('hex');
const batches = fs.readdirSync(`${root}/propositions`).filter(f => f.endsWith('.json')).sort();
const all = batches.flatMap(file => read(`${root}/propositions/${file}`).entries.map(entry => ({ ...entry, proposal_file: `${root}/propositions/${file}` })));
assert.equal(all.length, 900);
assert.equal(new Set(all.map(e => e.interaction_id)).size, 900);
const initial = batches.filter(f => /^lot-00[1-5]-/.test(f));
assert.equal(initial.length, 5);
const initialProof = initial.map(file => {
  const path = `${root}/propositions/${file}`;
  const before = execFileSync('git', ['show', `${resumeCommit}:${path}`], { encoding: 'utf8' }).replaceAll('\r\n', '\n');
  const after = fs.readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
  assert.equal(after, before, 'Initial proposals must remain intact: ' + file);
  return { file: path, sha256_lf: sha(after), unchanged_since: resumeCommit };
});
const initialIds = new Set(initial.flatMap(f => read(`${root}/propositions/${f}`).entries.filter(e => e.status === 'A_ARBITRER').map(e => e.interaction_id)));
assert.equal(initialIds.size, 20);
assert.ok(all.filter(e => initialIds.has(e.interaction_id)).every(e => e.status === 'A_ARBITRER'));
const domains = ['Histoire', 'Géographie', 'Sciences', 'Arts & Culture', 'Politique & Institutions', 'Économie', 'Sport'];
const domainStats = domains.map(domain => {
  const entries = all.filter(e => e.domain === domain);
  return { domain, examined: entries.length, nodes: new Set(entries.map(e => e.node_slug)).size,
    difficulties: [1, 2, 3, 4, 5].map(level => entries.filter(e => e.proposed.difficulty === level).length),
    to_arbitrate: entries.filter(e => e.status === 'A_ARBITRER').length };
});
const pending = all.filter(e => e.status === 'A_ARBITRER').map(e => ({
  interaction_id: e.interaction_id, interaction_slug: e.interaction_slug, node_slug: e.node_slug,
  domain: e.domain, proposal_file: e.proposal_file, initial_arbitration: initialIds.has(e.interaction_id),
  status: e.status, rationale: e.rationale, difficulty_rationale: e.difficulty_rationale,
  proposed: e.proposed, changes: e.changes, risks: e.risks, sources: e.sources,
  ...(e.grading_examples ? { grading_examples: e.grading_examples } : {}),
  ...(e.distractor_review ? { distractor_review: e.distractor_review } : {}),
  ...(e.replacement ? { replacement: e.replacement } : {})
}));
const replacements = [...new Set(all.filter(e => e.category === 'D').map(e => e.node_slug))].map(node_slug => {
  const entries = all.filter(e => e.node_slug === node_slug && e.category === 'D');
  assert.equal(entries.length, 3);
  return { node_slug, ...entries[0].replacement, interaction_ids: entries.map(e => e.interaction_id), status: 'PENDING_HUMAN_REVIEW_NO_MASTERY_TRANSFER' };
});
const typeChanges = all.filter(e => e.changes.type).map(e => ({ interaction_slug: e.interaction_slug, proposal_file: e.proposal_file,
  proposed_type: e.proposed.type, risks: e.risks }));
const experts = all.filter(e => e.proposed.difficulty === 5).map(e => ({ domain: e.domain, interaction_slug: e.interaction_slug,
  prompt: e.proposed.prompt, difficulty_rationale: e.difficulty_rationale, status: e.status, proposal_file: e.proposal_file }));
const result = { schema_version: 'v3-final-review-1', date: '2026-10-14', status: 'DRAFT_COMPLETE_COVERAGE_NOT_APPROVED',
  examined: all.length, remaining: 0, human_approved: 0, to_arbitrate: pending.length, to_validate: all.length - pending.length,
  initial_arbitrations: initialIds.size, initial_proposals_integrity: initialProof,
  proposal_files_sha256_lf: batches.map(file => ({ file: `${root}/propositions/${file}`, sha256_lf: sha(fs.readFileSync(`${root}/propositions/${file}`, 'utf8').replaceAll('\r\n', '\n')) })),
  domains: domainStats, expert_examples: experts, replacements, proposed_type_changes: typeChanges, entries: pending };
fs.writeFileSync(`${root}/ARBITRAGES_REFONTE_900.json`, JSON.stringify(result, null, 2) + '\n');
const link = e => `[${e.interaction_slug}](propositions/${e.proposal_file.split('/').at(-1)})`;
const text = `# Culture G V3 — Décisions restant à valider

État du 14 octobre 2026 : **900/900 interactions examinées**, **${pending.length} à arbitrer**, **${900 - pending.length} autres propositions à valider humainement**. Aucun accord V3 n’est enregistré. Les cinq lots initiaux sont comparés exactement au commit de reprise ; leurs **20 arbitrages sont conservés**, sans approbation implicite. Les empreintes et les détails complets se trouvent dans [le JSON](ARBITRAGES_REFONTE_900.json).

## Difficulté estimée par domaine

| Domaine | Examinées | Découverte 1 | Curiosité 2 | Exploration 3 | Approfondissement 4 | Expert 5 | À arbitrer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
${domainStats.map(d => `| ${d.domain} | ${d.examined} | ${d.difficulties.join(' | ')} | ${d.to_arbitrate} |`).join('\n')}

Les cinq niveaux sont représentés dans chaque domaine. Les huit propositions Expert ne sont pas huit validations de difficulté ressentie. La majorité reste en 2–3 ; la diversité et le volume de défis 4–5 doivent être éprouvés en bêta, particulièrement pour des parcours Experts prolongés. Aucune question facile n’a été artificiellement promue pour remplir un quota. Les paliers joueurs du modèle sont une proposition de design ; le moteur réel reste inchangé.

## Propositions Expert à relire

${experts.map(e => `- ${link(e)} — ${e.domain} : ${e.difficulty_rationale} Statut : \`${e.status}\`.`).join('\n')}

## Remplacements complets de connaissances

${replacements.map(e => `- \`${e.node_slug}\` → \`${e.proposed_node_slug}\` : ${e.mapping_reason}`).join('\n')}

Ces cinq correspondances portent sur 15 interactions. Elles ne créent aucun nouvel UUID canonique et ne permettent aucun transfert automatique de maîtrise. Les remplacements, même marqués à valider, demandent une décision explicite avant toute intégration.

## Changements de format proposés

${typeChanges.map(e => `- ${link(e)} → \`${e.proposed_type}\` : ${e.risks.join(' ')}`).join('\n')}

Les changements de solutions et niveaux sont également détaillés dans chaque proposition. Une différence de JSON de solution peut provenir d’un ordre d’options ou de variantes ; elle n’est pas présentée automatiquement comme un changement de vérité. Le staging V2 n’est pas assoupli pour importer ces propositions.

## Arbitrages exhaustifs

Pour chaque cas : décider de conserver, reformuler, remplacer ou compléter la source ; tracer la personne, la date et l’empreinte du contenu relu. Le statut actuel reste en attente. Un accès refusé ou un extrait indexé ne prouve pas une lecture intégrale.

${pending.map((e, i) => `### ${i + 1}. ${e.interaction_slug}${e.initial_arbitration ? ' — arbitrage initial conservé' : ''}

${e.domain} ; niveau ${e.proposed.difficulty} ; ${link(e)}.

${e.proposed.prompt}

À examiner : ${e.risks.join(' ')}

Sources : ${e.sources.map(s => `[${s.access}](${s.url}) — ${s.claim}`).join(' ; ')}
`).join('\n')}

## Limites de validation

Les exemples acceptés et refusés passent le correcteur réel, mais ne recensent pas toutes les formulations possibles. Tous les QCM doivent encore recevoir une revue humaine sémantique des réponses défendables, de la plausibilité et du niveau. Les proximités entre formats et les regroupements de sujets restent des points de revue, y compris hors des ${pending.length} réserves explicites. Les anciens ateliers pilotes affichent leurs brouillons préservés, pas automatiquement ces propositions réexaminées.

La couverture complète est un jalon éditorial. Elle ne constitue ni une nouvelle release jouable, ni une validation de progression observée, ni une autorisation de fusion ou de publication. PR #69 à maintenir Draft ; aucun accès à Supabase ou Vercel n’est autorisé à cette étape.
`;
fs.writeFileSync(`${root}/ARBITRAGES_REFONTE_900.md`, text);
console.log(JSON.stringify({ examined: 900, pending: pending.length, initial_pending_unchanged: 20, type_changes: typeChanges.length, replacement_nodes: replacements.length, expert_proposals: experts.length }));
