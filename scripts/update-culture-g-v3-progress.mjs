// Rebuild references and counts from authored proposals, never from blank cards.
import fs from 'node:fs';
const root = 'docs/editorial/v3';
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const inventory = read(`${root}/INVENTAIRE_REFONTE_900.json`);
const proposals = new Map();
if (fs.existsSync(`${root}/propositions`)) for (const file of fs.readdirSync(`${root}/propositions`).filter(f => f.endsWith('.json')).sort()) {
  const filename = `${root}/propositions/${file}`;
  for (const entry of read(filename).entries) {
    if (proposals.has(entry.interaction_slug)) throw new Error('Duplicate proposal ' + entry.interaction_slug);
    proposals.set(entry.interaction_slug, { entry, filename });
  }
}
for (const e of inventory.entries) {
  const found = proposals.get(e.interaction_slug);
  e.proposal_file = found?.filename ?? null;
  e.status = found?.entry.status ?? 'A_EXAMINER';
}
fs.writeFileSync(`${root}/INVENTAIRE_REFONTE_900.json`, JSON.stringify(inventory, null, 2) + '\n');
const domains = ['Histoire', 'Géographie', 'Sciences', 'Arts & Culture', 'Politique & Institutions', 'Économie', 'Sport'];
const entries = [...proposals.values()].map(p => p.entry);
const levels = [1, 2, 3, 4, 5].map(n => entries.filter(e => e.proposed.difficulty === n).length);
const categories = ['A', 'B', 'C', 'D'].map(c => entries.filter(e => e.category === c).length);
const complete = entries.length === 900;
const pilotIds = new Set(fs.readdirSync(`${root}/pilote`).filter(f => f.endsWith('.json')).flatMap(f => read(`${root}/pilote/${f}`).entries.map(e => e.interaction_id)));
const advanced = [...fs.readFileSync(`${root}/PILOTE_AVANCE_14_BROUILLON.md`, 'utf8').matchAll(/^## \d+\.[^\r\n]*?`([a-z0-9-]+)`/gm)].map(m => m[1]);
if (advanced.length !== 14) throw new Error('Advanced pilot headings changed: review the mapping');
const advancedReviewed = advanced.filter(slug => entries.some(e => e.node_slug === slug && e.origin === 'PILOTE_AVANCE_14')).length;
const rows = domains.map(domain => {
  const total = inventory.entries.filter(e => e.domain === domain);
  const done = entries.filter(e => e.domain === domain);
  const full = new Set(total.filter(e => total.filter(x => x.node_slug === e.node_slug).every(x => proposals.has(x.interaction_slug))).map(e => e.node_slug));
  return `| ${domain} | ${done.length} | ${total.length} | ${total.length - done.length} | ${full.size}/${new Set(total.map(e => e.node_slug)).size} |`;
});
const next = domains.flatMap(domain => inventory.entries.filter(e => e.domain === domain && !e.proposal_file))[0];
const decisionNodes = c => new Set(entries.filter(e => e.category === c).map(e => e.node_slug)).size;
const content = `# Culture G V3 — Progression de la refonte des 900 interactions

État du 14 octobre 2026. **Propositions séparées, aucune publication, aucune validation humaine supposée.**

Branche : \`content/culture-g-v3-pilote-70\` ; [PR #69](https://github.com/titiduris-boop/euresia/pull/69) Draft. Pilote initial : \`b471f0f162cdd9904df67841e00edfb66400c525\`. Main audité : \`85a93d5\`, intégré à la branche de proposition pour conserver les duels de 20 secondes. Les travaux d’authentification présents sur main sont conservés ; les branches non fusionnées restent intactes.

## Couverture réelle

**${entries.length}/900 interactions examinées et proposées ; ${900 - entries.length} restantes.** Les 900 UUID sont inventoriés, mais l’inventaire seul ne vaut pas examen éditorial. Les références proviennent de Git V2 et d’une capture éditoriale locale vérifiée du 13 octobre (empreinte dans le JSON), sans connexion Supabase. Cette capture ancienne sert aux identités, jamais à publier.

| Domaine | Examinées | Total | Restantes | Connaissances entièrement examinées |
| --- | ---: | ---: | ---: | ---: |
${rows.join('\n')}

Pilote d’accueil réexaminé : **${entries.filter(e => pilotIds.has(e.interaction_id)).length}/70**. Pilote avancé lié à un UUID et réexaminé : **${advancedReviewed}/14**. Les brouillons initiaux restent préservés dans leurs fichiers ; les nouvelles décisions priment uniquement dans \`propositions/\`.

## Difficultés et décisions

| Difficulté | 1 | 2 | 3 | 4 | 5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Interactions proposées | ${levels.join(' | ')} |

Catégories par interaction : A ${categories[0]}, B ${categories[1]}, C ${categories[2]}, D ${categories[3]}. Connaissances concernées : A ${decisionNodes('A')}, B ${decisionNodes('B')}, C ${decisionNodes('C')}, D ${decisionNodes('D')} ; ces ensembles peuvent se recouper et ne s’additionnent pas. Une catégorie D exige une correspondance explicite vers la connaissance de remplacement.

**${entries.filter(e => e.status === 'A_ARBITRER').length} propositions à arbitrer** ; ${entries.filter(e => e.status === 'A_VALIDER').length} à valider humainement. Aucun résultat bêta ni accord V3 n’est enregistré. Les niveaux sont estimés éditorialement, sans imposer la distribution indicative comme quota.

## Vérifications et limites

Le test \`node scripts/test-culture-g-v3-catalog.mts\` vérifie 900 références, l’intégrité des 300 fichiers publiés (fins de ligne CRLF/LF neutralisées pour Windows/Linux), les UUID/slugs, les solutions, les options, les changements de type/niveau/notation, les sources et les exemples du correcteur réel. Des sondes de mutation vérifient le refus des références et clés invalides. \`--complete\` exige 900 propositions et cinq niveaux par domaine : le chantier partiel ne peut pas passer ce contrôle final.

Les accès aux sources sont décrits par question : page consultée, extrait de recherche ou accès refusé. Un extrait ne prouve pas la consultation intégrale. Les QCM restent soumis à une revue humaine sémantique. Les tests ne prouvent ni l’intérêt, ni la difficulté ressentie, ni l’absence de toute réponse défendable.

Les changements de type et niveau restent des propositions : le protocole de release V2 exige actuellement leur stabilité. Une future release V3 demandera une conception compatible avec les sessions et versions historiques ; aucun assouplissement n’est appliqué ici.

## Reprise

${complete ? 'Les 900 interactions ont été examinées. Il ne reste aucun lot de découverte à parcourir. La suite est la revue humaine des propositions et des arbitrages, puis une bêta pour mesurer les difficultés ressenties. Consulter `ARBITRAGES_REFONTE_900.md` et le rapport de chantier ; ne pas assimiler couverture complète et approbation.' : `Poursuivre les interactions encore non examinées dans l’ordre de mission, en conservant les 84 pilotes déjà examinés. Première interaction non examinée : \`${next?.interaction_slug ?? 'aucune'}\` (${next?.domain ?? 'catalogue complet'}). Consulter le rapport de chantier et les fichiers de lots pour les vérifications réellement exécutées.`}

Ne modifier ni \`content/nodes\`, ni les versions V1/V2, ni le moteur de progression. Aucune migration, synchronisation, fusion ou publication n’est autorisée.
`;
fs.writeFileSync(`${root}/PROGRESSION_REFONTE_900.md`, content);
const reportPath = `${root}/RAPPORT_CHANTIER_REFONTE_900.md`;
if (fs.existsSync(reportPath)) {
  let report = fs.readFileSync(reportPath, 'utf8');
  report = report.replace(/\*\*(?:Chantier incomplet|Couverture éditoriale complète) : \d+\/900 interactions examinées, \d+ restantes\.\*\*/,
    `**${complete ? 'Couverture éditoriale complète' : 'Chantier incomplet'} : ${entries.length}/900 interactions examinées, ${900 - entries.length} restantes.**`);
  const nextNodes = [];
  let nextCount = 0;
  for (const item of domains.flatMap(domain => inventory.entries.filter(e => e.domain === domain && !e.proposal_file))) {
    if (nextNodes.includes(item.node_slug)) continue;
    nextNodes.push(item.node_slug);
    nextCount += inventory.entries.filter(e => e.node_slug === item.node_slug && !e.proposal_file).length;
    if (nextCount >= 30) break;
  }
  const historyRemaining = inventory.entries.filter(e => e.domain === 'Histoire' && !e.proposal_file).length;
  const resume = complete ? `## Reprise exacte

**900/900 interactions examinées, aucune interaction à découvrir.** Les 84 propositions pilotes et les compléments sont tous référencés. ${entries.filter(e => e.status === 'A_ARBITRER').length} propositions restent à arbitrer ; les autres restent à valider humainement. La couverture complète n’est ni une approbation humaine ni une recette bêta.

La prochaine étape est la revue des décisions dans \`ARBITRAGES_REFONTE_900.md\` et son JSON, puis la validation du style, des distracteurs et des difficultés ressenties. Les recouvrements Histoire des deux Gutenberg, routes de la soie et Réformes ont reçu des angles distincts ou une correspondance explicite dans les lots 006/007 ; leurs éventuelles réserves restent celles des entrées, sans recommencer leur audit.

Relancer \`node scripts/test-culture-g-v3-catalog.mts --complete\` après tout changement de proposition. Les cinq remplacements de connaissances et les changements de type, cible ou niveau restent des propositions séparées. Aucun acquis historique ne doit être transféré automatiquement.

PR #69 à conserver Draft. Aucun accès à Supabase ou Vercel, aucune migration, fusion, modification du moteur de progression ou publication n’est autorisé à cette étape.
` : `## Reprise exacte

État courant généré à partir des lots : **${entries.length}/900**, ${900 - entries.length} restantes, ${entries.filter(e => e.status === 'A_ARBITRER').length} à arbitrer. Il reste **${historyRemaining} interactions Histoire**, puis ${inventory.entries.filter(e => e.domain !== 'Histoire' && !e.proposal_file).length} dans les autres domaines. Les comptes des séquences historiques ci-dessus restent des photographies datées.

Sélectionner les entrées \`A_EXAMINER\` dans \`INVENTAIRE_REFONTE_900.json\`. Ne pas recommencer les UUID ayant déjà une proposition. Prochain lot proposé dans l’ordre de mission (${nextCount} interactions encore non examinées) : ${nextNodes.map(n => '`' + n + '`').join(', ')}. Les sources et les originaux devront être lus avant de compter ce lot.

Les anciens arbitrages ne sont pas approuvés automatiquement. Les conflits de sources, réponses libres et doublons demeurent à examiner ; toute nouvelle décision doit être tracée explicitement. Résoudre les recouvrements entre les deux Gutenberg, les deux routes de la soie et les deux Réformes par des angles différents ou une correspondance de remplacement.

À 900/900 seulement, préparer le rapport final et exécuter \`node scripts/test-culture-g-v3-catalog.mts --complete\`. La couverture complète ne vaudra pas approbation humaine ni recette bêta. Aucun accès à Supabase ou Vercel, aucune migration, fusion ou publication n’est autorisé à cette étape.
`;
  report = report.slice(0, report.indexOf('## Reprise exacte')) + resume;
  fs.writeFileSync(reportPath, report);
}
console.log(JSON.stringify({ audited: entries.length, remaining: 900 - entries.length, difficulty: levels, categories }));
