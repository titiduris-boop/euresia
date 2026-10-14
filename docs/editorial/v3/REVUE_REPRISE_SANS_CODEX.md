# Culture G V3 — Reprise technique sans Codex

Date : 14 octobre 2026. Travail directement réalisé depuis le connecteur GitHub sur la branche `feat/culture-g-v3-integration-staging`.

## Constat après audit
Depuis `f578c11629c2abb317e076ceb89b265e8f1084fb`, trois commits ont déjà ajouté le branchement HTTP des versions, le catalogue serveur, une politique par domaine, une seconde couche SQL expérimentale, les fixtures et tests applicatifs et des ajustements CI/navigateur. Voir `RAPPORT_BRANCHEMENT_APPLICATIF_V3.md`.

La documentation du dépôt rapporte des succès locaux pour les 900 corrections HTTP et PostgreSQL isolé. Ils ne sont **pas** reproduits dans la présente session. Le rapport indique également qu'une recette navigateur réelle et les contrôles finaux restaient à compléter.

## Correctif réellement commité
Dans `lib/learning/selection-catalog-v3.ts` :
- rejet des interactions dupliquées ou dont le `release_id` ne correspond pas à la release sélectionnée ;
- rejet des identités vides, formats inconnus, difficultés hors 1–5, questions vides, payloads publics mal formés ;
- pour V3 uniquement, vérification de 900 interactions et 300 identifiants de connaissances distincts ;
- seules les colonnes publiques existantes continuent à être chargées.

Commit : `0eab5cfc47ad10f0faa7c61ea27d195c55def74b`.

## Validation et limites de cette intervention
Aucun test local, lint, TypeScript, CI ou navigateur n'a été exécuté ici. Le commit constitue un durcissement défensif, **pas** une certification de l'ensemble du branchement V3. Vérifier notamment que le catalogue V3 contient les 300 identifiants de connaissances distincts attendus lors du chargement réel. Aucun accès Supabase, migration, déploiement, merge ou modification de production n'a été effectué.

## Priorités suivantes
1. Exécuter à distance la CI de staging existante et consulter les logs plutôt que déduire un PASS de la présence du workflow.
2. Étendre les tests de `loadSelectionCatalogV3` aux cas négatifs : doublon, mauvaise release, pagination incomplète, 299 connaissances, mauvaise difficulté.
3. Exécuter une vraie recette navigateur avec stack éphémère : première visite, diagnostic 10/30, Express, réactivation, défi, duel, progression, reprise V2, rollback.
4. Vérifier l'intégrité et la rétention des présentations des deux releases avant la préparation de publication.
5. Conserver le SQL expérimental hors migrations actives et le blocage de publication.

Aucun changement en production autorisé.
