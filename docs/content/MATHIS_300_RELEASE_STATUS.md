# Lot Mathis — état de préparation de 300 fiches (10 octobre 2026)

## Contenu GitHub
- 105 fichiers historiques approuvés, inchangés.
- 186 nouvelles fiches du lot Mathis conservées en `pending`.
- Neuf doublons de questions/faits évalués retirés de la PR, détaillés dans `MATHIS_195_DUPLICATE_EXCLUSIONS.md`.
- Neuf fiches nouvelles ajoutées en `pending` : osmose, effet Doppler, mitose, traité de Tordesillas, pierre de Rosette, effet de Coriolis, fugue musicale, habeas corpus et coût marginal.
- **Objectif Git : 300 JSON / 900 interactions** (à confirmer par le validateur local). Les neuf fichiers ajoutés ont trois interactions chacun.

## Revue éditoriale
- Les **52 paires initiales** ont fait l'objet d'une lecture de l'idée centrale et de la question libre et sont consignées dans `MATHIS_195_REVIEW_MATRIX.md` ; neuf doublons retirés, dix rapprochements encore à différencier ou vérifier.
- Les cinq réserves factuelles prioritaires ont été traitées par des modifications des JSON, sans approbation.
- Les références sources des 186 nouvelles fiches conservées, ainsi que celles des neuf fiches créées, **ne sont pas certifiées individuellement**. Le répertoire de références du rapport `scripts/audits/mathis-195-v1.json` est un instantané antérieur à l'exclusion des doublons et à l'ajout des nouveaux thèmes : il ne doit pas être présenté comme audit à jour.
- Les neuf nouvelles fiches disposent d'une référence thématique chacune, dont l'ouverture automatisée n'a pas pu être confirmée ; elles restent en `pending`.

## Étapes de contrôle non encore exécutées après la dernière modification
```bash
node scripts/validate-all-content.mjs
node scripts/audit-content-quality-v2.mjs --check
node scripts/audit-mathis-195-v1.mjs
node scripts/import-all-content.mjs --dry-run
npm run lint
git diff --check
```

L'environnement GitHub accessible depuis l'assistant ne dispose pas d'un exécuteur local de ce dépôt privé. Les tests précédemment verts ne prouvent pas que cette nouvelle version passe.

## Publication
**Non autorisée à ce stade** : aucun passage de `pending` à `approved`, aucune fusion de la PR #55, aucun import dans Supabase, aucun traitement des données joueurs.

## Point de vigilance
L'objectif `300` porte sur le nombre de fiches dans le Git, pas sur un nombre de fiches éditorialement approuvées ou jouables en production. Les scripts de préparation/audit ont été adaptés au total 300 et au lot nouveau 195 ; régénérer les artefacts d'audit après les tests et revoir les dix recouvrements restants.
