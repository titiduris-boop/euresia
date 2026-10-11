# Eurésia — Modernisation des tests historiques du cerveau

**Statut :** PR Draft, travail en cours. Base `main` après publication de la PR #62 (`86ec98e8`). **Aucune suppression ou modification de code applicatif.**

## Contexte

Les tests de conception créés à l'époque des routes internes `/protected/brain` n'avaient pas été mis à jour après la publication des routes canoniques `/jeu/cerveau`. Ils sont toujours présents et protégeaient une partie du comportement historique, mais contiennent des assertions contraires aux liens désormais réellement affichés.

La PR #62 a validé l'interface actuelle grâce à `test:active-ui-cleanup-v1` et `test:brain-intensity-v3`, tout en préservant les anciens tests pour une modernisation distincte.

## Lot traité

- `scripts/test-brain-v1.mts` : lien de retour vers `/jeu/cerveau` au lieu de `/protected/brain`, et vérification explicite qu'aucun lien `/protected/` n'est rendu dans le détail.
- `scripts/test-brain-design-v1.mts` : liens des sélections clavier, clic, tactile et aperçu vers `/jeu/cerveau/{domaine}`, sans modifier les scénarios.
- Nouveau workflow GitHub `legacy-brain-tests.yml` : exécute `npm ci`, lint, TypeScript, `test:brain`, `test:brain-design-v1` et la suite SSR actuelle `test:active-ui-cleanup-v1`.

Aucune fonction runtime, migration, base Supabase, fiche de connaissance, composant UI ni image n'est modifiée.

## Garde-fous et reste du chantier

- [ ] Faire réussir les deux suites historiques sur GitHub Actions. Si d'autres attentes obsolètes sont détectées, les comparer au code actuellement livré avant correction ; **ne jamais effacer une assertion uniquement pour obtenir un test vert**.
- [ ] Garder la PR en Draft jusqu'à CI et prévisualisation Vercel vérifiées ; pas de fusion sans feu vert.
- [ ] Moderniser ensuite `test-home-v1`, `test-home-design-v1` et `test-product-design-v1` dans des PR séparées pour préserver le contexte des scénarios historiques.
- [ ] Traiter séparément le décalage `next@16.3.6` / `eslint-config-next@15.3.1` avec régénération du lockfile. Aucun changement de versions n'est inclus ici.
