# Eurésia V4.9.3 — Installer et vérifier en local

**Prérequis :** Eurésia local `feat/culture-g-v3-integration-staging`, avec V4.9.2 commitée (`02f5ffe`), tests et build précédents passés. Utiliser le dossier de travail existant, sans checkout ni réinitialisation.

## 1. Copier le pack

Dézipper à la racine de `C:\Users\TitouanPETIT\Dev\euresia`, en conservant les sous-dossiers. **Les fichiers fournis sont tous nouveaux : aucun fichier existant n'est remplacé par l'archive.**

L'installateur appliquera ensuite une modification ciblée aux deux fichiers locaux existants. Ne pas re-copier le ZIP V4.9.2 : les corrections locales Next.js 16 et ESLint doivent être conservées.

## 2. Intégrer V4.9.3 sans écraser V4.9.2

Dans PowerShell, à la racine Eurésia :

```powershell
cd C:\Users\TitouanPETIT\Dev\euresia
git status --short
node scripts/install-scoring-interpretation-v4-9-3.mjs --check
node scripts/install-scoring-interpretation-v4-9-3.mjs --apply
```

L'installateur vérifie `requireAdminV1()` dans la route et l'absence du `force-dynamic` interdit par `cacheComponents`. Il n'accède pas à GitHub ni à Supabase. Il garde une sauvegarde temporaire des fichiers modifiés hors du dépôt et est idempotent ; un second `--apply` doit indiquer `UNCHANGED`.

S'il signale une ancre inattendue, **stopper**, ne pas remplacer manuellement le composant : nous regarderons le diff exact de ta version.

## 3. Tests

```powershell
node scripts/test-admin-scoring-v4-9-3.mts
node scripts/test-admin-scoring-v4-9-3-integration.mts
node scripts/test-admin-scoring-v4-9-2.mts
npm run check:local
npm run build
$LASTEXITCODE
git status --short
```

Attendre `0` après `npm run build`. Vérifier notamment que l'ancien test V4.9.2 n'exige plus `force-dynamic`.

## 4. Recette navigateur

```powershell
npm run dev
```

Avec le compte admin : `http://localhost:3000/admin/v4-lab/scoring`.

- « Même question répétée » au dernier pas : **1 / 7**, **1 notion distincte**, **39 / 40 reprises** ; signal répétitif.
- « Spécialiste Sciences » au dernier pas : **1 / 7**, **45 notions distinctes**, niveau global partiel.
- « Généraliste » au dernier pas : **7 / 7**, davantage de diversité mais aucune « fiabilité garantie ».
- Les courbes C4 et V4.9.1 restent distinctes visuellement (ligne stabilisée pointillée), la première estimation est lisible, le bouton « Missions réelles » a sa flèche.
- Tester 390/768/1440 px ; vérifier que les profils et le curseur fonctionnent.
- Refaire le test joueur ordinaire InPrivate : l'accès à la route admin doit être refusé.

## 5. Conserver le travail

Ne pas committer avant la validation du build et de la recette. **Ne pas lancer `git add .`** : les dossiers de recette V4.8 et le rapport JSON restent volontairement non suivis. Nous choisirons les seuls fichiers V4.9.3 et les deux modifications ciblées après vérification.

Aucun push, migration, GitHub Action ou déploiement en production n'est inclus.
