# Eurésia — Audit initial de synchronisation des connaissances

Checkpoint : 2026-10-09. Base Supabase de production : `ishxjyxupdjooiundlfq`.

## État vérifié

| Indicateur | Valeur |
|---|---:|
| Fichiers JSON `content/nodes` sur GitHub main | 105 |
| Knowledge Nodes dans Supabase | 96 |
| Slugs communs | 74 |
| Slugs seulement GitHub | 31 |
| Slugs seulement Supabase | 22 |
| Interactions Supabase | 248 |
| Missions Supabase | 76 |
| Étapes de mission Supabase | 304 |

Les 22 fiches historiques ne doivent pas être supprimées sans analyse des liens, historiques joueurs et doublons sémantiques. Les 31 fiches GitHub ne doivent pas être publiées sans validation éditoriale.

## Pipeline existant

- `scripts/import-all-content.mjs --dry-run` : inspecte et valide les JSON sans écriture.
- `scripts/import-all-content.mjs --publish-approved` : publie tous les contenus approuvés ; **peut mettre à jour des fiches déjà présentes**, donc à ne pas exécuter globalement sans diff et garde-fous.
- `scripts/import-content.mjs <file.json> --dry-run --publish` : analyse ciblée.
- `scripts/import-content.mjs <file.json> --publish` : import ciblé après validation.
- `scripts/sync-missions.mjs --dry-run --only-slugs=...` : prévisualise la fabrication des missions ciblées.
- `scripts/sync-missions.mjs --sync --only-slugs=...` : écrit les missions ciblées, mais exige que Knowledge Nodes et trois interactions validées existent déjà en base.

## Garde-fous impératifs

1. Comparer les 105 JSON au contenu complet de Supabase, pas seulement aux slugs.
2. Confirmer `editorial_review.status === "approved"` et les tests de qualité.
3. Prévisualiser les effets par slug avant publication, enregistrer les compteurs avant et après.
4. Ne jamais supprimer automatiquement les 22 slugs historiques ni réécrire les résultats des joueurs.
5. Publier par lots ciblés, vérifier Knowledge Nodes, interactions, sources, solutions, missions et étapes.
6. Ne pas intégrer de secrets dans le dépôt ni dans les logs GitHub Actions.

Statut : **audit initial seulement**. Aucune synchronisation des contenus en production n'a été exécutée.
