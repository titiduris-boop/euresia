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
- Mise à jour des tests `test-brain-v1`, `test-brain-design-v1`, `test-home-design-v1` et `test-product-design-v1` pour contrôler les vrais composants toujours affichés.
- Maintien des assertions d'accessibilité, de tokens CSS et de sécurité ; aucun changement d'écran, de logique serveur, de routing ou d'identité joueur.
- Workflow GitHub ciblé pour `npm ci`, lint, types, analyse d'imports et quatre tests métier.
- L'historique Git des composants reste disponible dans les anciens commits.

## Conditions avant fusion

- [ ] CI spécifique et build Vercel READY sur **le dernier commit**.
- [ ] Examiner toute régression dans les tests ; réparer, sans supprimer les assertions utiles.
- [ ] Contrôler rapidement l'accueil, le cerveau, la progression et l'accès au jeu dans la prévisualisation.
- [ ] Feu vert explicite avant fusion sur `main`.

## Exclusions

Aucune suppression dans `content/nodes/` (300 connaissances), les 38 migrations Supabase, les données joueurs, les outils d'import/synchronisation ou les visuels de cerveau en production. Les 43 scripts non déclarés directement dans npm/CI restent soumis à une revue séparée.
