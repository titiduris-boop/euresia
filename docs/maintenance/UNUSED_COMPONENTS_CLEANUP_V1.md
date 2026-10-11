# Lot 3 — Retrait des composants React non utilisés

Statut : **PR Draft — non fusionnée**. Base de travail : `main` après fusion de la PR #61 (`3d5baa6f`).

## Vérification préalable

L'audit statique de la PR #61 a identifié trois composants sans import depuis les pages de l'application ni depuis les autres modules. Ils étaient seulement lus en tant que **texte** par des tests historiques. Les composants réellement utilisés dans les parcours joueur restent inchangés.

| Ancien composant | Composant / test de référence désormais utilisé |
| --- | --- |
| `components/brain/brain-domain-modules.tsx` | `components/brain/brain-explorer-v2.tsx` |
| `components/brain/brain-visual-v1.tsx` | `components/brain/brain-visual-v2.tsx` |
| `components/home/knowledge-rating-card.tsx` | `components/home/home-overview.tsx` et composants associés |

## Modifications proposées

- Suppression **dans cette branche uniquement** des trois anciens composants.
- Retrait des références aux fichiers supprimés dans les anciens tests `test-brain-v1`, `test-brain-design-v1`, `test-home-design-v1` et `test-product-design-v1`. Ces suites historiques ne sont **pas** toutes compatibles avec les évolutions de l'application et leur modernisation complète est un chantier distinct.
- Nouvelle suite de régression `test:active-ui-cleanup-v1` : rendu serveur de l'accueil et du cerveau actuels, sept domaines, URLs `/jeu/...`, contrôles d'accessibilité et absence de références aux anciens composants.
- Contrôles d'accessibilité, de structure, de navigation et de sécurité appliqués aux composants actuels ; aucun changement d'écran, de logique serveur, de routing ou d'identité joueur.
- Workflow GitHub ciblé pour `npm ci`, lint, TypeScript, analyse d'imports, `test:active-ui-cleanup-v1` et `test:brain-intensity-v3`.
- L'historique Git des composants reste disponible dans les anciens commits.

## Dette de tests historiques détectée

Le premier workflow de cette PR (commit `dbb462cc`) a terminé en échec sur une assertion de `test-brain-v1` qui attendait `href="/protected/brain"` alors que le composant livré utilise depuis la refonte `href="/jeu/cerveau"`. Cette attente existait déjà dans `main` avant les suppressions.

De même, `test-home-v1`, `test-home-design-v1` et d'autres suites utilisent encore des URLs `/protected/...` et des détails visuels historiques. Elles restent dans le dépôt, mais **ne doivent pas être présentées comme vertes ni servir seules de contrôle de non-régression** tant que leurs assertions n'ont pas été mises à jour.

La nouvelle suite cible l'UI actuelle. La modernisation complète des anciens tests, en conservant les contrôles utiles, doit faire l'objet d'une PR distincte avant d'élargir la matrice de tests obligatoires.

## Conditions avant fusion

- [ ] CI spécifique et build Vercel READY sur **le dernier commit**.
- [ ] Examiner toute régression dans les tests ; réparer, sans supprimer les assertions utiles.
- [ ] Contrôler rapidement l'accueil, le cerveau, la progression et l'accès au jeu dans la prévisualisation.
- [ ] Feu vert explicite avant fusion sur `main`.

## Exclusions

Aucune suppression dans `content/nodes/` (300 connaissances), les 38 migrations Supabase, les données joueurs, les outils d'import/synchronisation ou les visuels de cerveau en production. Les 43 scripts non déclarés directement dans npm/CI restent soumis à une revue séparée.
