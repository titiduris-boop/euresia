# Installer V4.9.1 — scoring expérimental (sans production)

## Prérequis

- Être dans `C:\Users\TitouanPETIT\Dev\euresia` sur `feat/culture-g-v3-integration-staging`.
- Avoir le commit local `c859d30` (`feat(v4.9): add experimental contextual Elo scoring candidate`).
- Ne pas utiliser `git pull`, `git reset`, `git clean` ni écraser des fichiers locaux.

## Installation

Extraire le ZIP et **copier son contenu à la racine du projet** en conservant les sous-dossiers `lib/learning`, `scripts`, `docs/maintenance`, `reports`. Les chemins du ZIP sont nouveaux par rapport au commit `c859d30`. Ne pas remplacer `lib/learning/knowledge-rating-v4-candidate-4.ts` ni sa config d'origine.

## Vérification

```powershell
cd C:\Users\TitouanPETIT\Dev\euresia
Test-Path .\scripts\test-v4-candidate-4-stability.mts
node scripts/test-v4-candidate-4-stability.mts
node scripts/compare-v4-candidate-4-stability.mts
node scripts/analyse-v4-candidate-4-calibration.mts
npm run check:local
npm run build
$LASTEXITCODE
```

Attendre la fin de chaque commande (PowerShell affiche `>>` pendant un bloc multi-ligne collé, c'est normal). Le code de sortie final doit être `0`. Les avertissements `MODULE_TYPELESS_PACKAGE_JSON` sont généralement non bloquants.

Rapport : `docs/maintenance/SCORING_V4_9_1_STABILITY.md` et `reports/V491_AUDIT_AGREGATS.md`.

## Sauvegarde (uniquement après recette)

```powershell
git status --short
git diff --check
```

Ne pas faire `git add .` : deux éléments de recette V4.8 sont encore volontairement non suivis (`EURESIA_V4_8_RECETTE_2026-10-16/` et `scripts/qa-v4-8-authenticated.mts`). Une sélection explicite des nouveaux fichiers V4.9.1 sera faite après validation.

Aucun fichier n'intervient dans les routes de jeu ; le profil expérimental n'est pas activé. Le travail est strictement local tant qu'aucun push/deploy n'est entrepris.
