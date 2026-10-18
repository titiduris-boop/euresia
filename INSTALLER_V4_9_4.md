# Installer Eurésia V4.9.4 — preuves historiques en lecture seule

## Pré-requis

Branche locale `feat/culture-g-v3-integration-staging`, commit V4.9.3
`d946255` présent. **Ne pas réinitialiser ni mettre à jour la branche Git** :
elles contient les travaux locaux plus récents que le dépôt GitHub distant.

Le pack ne remplace aucun des fichiers V4.7–V4.9.3 existants.

## Installation Windows

1. Extraire **uniquement le contenu du ZIP** à la racine de
   `C:\Users\TitouanPETIT\Dev\euresia` en conservant `app`, `lib`, `scripts`,
   `docs`, `reports`, `sql`.
2. Vérifier que les fichiers sont bien dans leurs sous-dossiers :

```powershell
cd C:\Users\TitouanPETIT\Dev\euresia
Test-Path .\app\admin\v4-lab\history\page.tsx
Test-Path .\scripts\test-admin-scoring-history-v4-9-4.mts
```

Les deux commandes doivent retourner `True`.

## Recette locale

```powershell
node scripts/test-admin-scoring-history-v4-9-4.mts
npm run check:local
npm run build
$LASTEXITCODE
```

Le code attendu pour le build est `0`. Dans un premier temps, si `npm run dev`
est déjà actif, l'arrêter avant `npm run build` afin d'éviter les conflits
sur `.next`. La compatibilité avec les vrais types du dépôt et le build complet
restent à vérifier sur le PC.

Relancer `npm run dev`, ouvrir :

`http://localhost:3000/admin/v4-lab/history`

Avec le compte administrateur : inspecter au moins deux missions réelles. Les
états après V0.1 doivent être visibles ; la valeur avant et le delta historique
restent absents. Aucun score historique C4 fictif.

Ensuite ouvrir une session InPrivate avec un joueur non administrateur et saisir
la même URL. L'accès doit être refusé, normalement par redirection `/jeu`.

## Git après vérification

Ne pas lancer `git add .` : d'anciens fichiers de recette restent non suivis.
Inspecter :

```powershell
git status --short
git diff --check
```

Attendre validation locale avant tout commit. Aucun push, GitHub Actions,
migration Supabase ou déploiement de production n'est prévu ici.
