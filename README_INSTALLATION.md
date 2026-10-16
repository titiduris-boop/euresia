# Pack Euresia V4.9 - Candidate 4 (experimentale)

## Installation sur le PC Windows

Source locale attendue : `C:\Users\TitouanPETIT\Dev\euresia`, sur la branche `feat/culture-g-v3-integration-staging`, apres le commit local V4.8 `e96f73e`.

1. Faire `git status --short` pour voir les changements preexistants.
2. Extraire cette archive directement a la racine de `euresia` : elle contient `lib/`, `scripts/`, `docs/` et `reports/` a fusionner avec les dossiers existants.
3. Ne PAS ecraser les fichiers existants ; tous les chemins fournis sont nouveaux.
4. Ne pas ajouter automatiquement `EURESIA_V4_8_RECETTE_2026-10-16/`, les tests exploratoires de V4.8 ni les secrets au prochain commit.

## Commandes PowerShell

```
cd C:\Users\TitouanPETIT\Dev\euresia
node scripts/test-v4-candidate-4.mts
node scripts/compare-v4-candidate-4.mts
npm run check:local
npm run build
```

Option pour ecrire les rapports locaux (pas necessaire) :

```
node scripts/compare-v4-candidate-4.mts --write-report
```

## Limites de cette livraison

- Code et tests purs verifies dans le conteneur de preparation (Node 22 + TypeScript strict).
- Le script comparatif a ete verifie structurellement sur des simulations avec modules miroirs de test ; **le comparatif V0.1/C3 effectif doit etre lance sur le vrai depot local**, que nous ne pouvons pas lire directement depuis le PC Windows.
- Aucun fichier V0.1, Candidate 3, V4.8, Player Runtime, Supabase ni GitHub n'est remplace ou modifie.
- Aucune migration, aucune re-ecriture d'XP ou de KR, aucun push et aucun deploiement.

Documentation technique : `docs/maintenance/SCORING_V4_9_CANDIDATE4.md`.
