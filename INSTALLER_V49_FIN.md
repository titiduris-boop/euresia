# Installation et clôture automatique Eurésia V4.9

## Prérequis

- Branche locale Windows : `feat/culture-g-v3-integration-staging`, contenant V4.9.4 (`7cf3f08`).
- Les 8 fichiers V4.9.5 doivent déjà être présents ; s'ils ont été commités, le script saute leur commit.
- Les dossiers de recette V4.8, les agrégats JSON non suivis et le script QA V4.8 ne doivent pas être ajoutés.
- Aucun push ni déploiement demandé. Les scores V0.1 et XP restent inchangés.

## Étapes uniques sur le PC Windows

1. Décompresser le ZIP **à la racine** de `C:\Users\TitouanPETIT\Dev\euresia`, en conservant les répertoires `lib`, `scripts`, `sql`, `docs` et `reports`. Tous les chemins du pack sont **nouveaux**.
2. Ouvrir VS Code dans le projet.
3. Dans PowerShell, lancer les contrôles et, uniquement s'ils passent, sauvegarder les commits **locaux** :

```powershell
cd C:\Users\TitouanPETIT\Dev\euresia
powershell -ExecutionPolicy Bypass -File scripts\finish-v49.ps1 -Commit
```

Le script vérifie la branche et la présence du commit V4.9.4, interdit d'inclure d'autres fichiers Git, contrôle l'absence de changements en cours dans les endpoints joueur, exécute les tests V4.9.5/V4.9.6 et `npm run check:local`/`npm run build`. En cas d'échec, il s'arrête **avant** de créer un commit.

**Option vérification seule :** sans `-Commit`, il lance les tests sans sauvegarder Git.

## Si la recette est réussie

Le script produit au maximum deux commits : V4.9.5 puis V4.9.6. Il ne lance jamais `git push`, Vercel, une migration ou un appel Supabase. Les anciens éléments non suivis restent présents.

Le laboratoire de capture reste accessible au compte administrateur via : `http://localhost:3000/admin/v4-lab/capture`. Pour la sécurité, il faut vérifier en InPrivate qu'un utilisateur ordinaire est redirigé et ne reçoit pas de données administrateur.

## SQL transactionnel expérimental V4.9.6

Ne pas appliquer les fichiers `sql/v496_*` sur le projet Supabase existant. Ils sont destinés exclusivement à une base PostgreSQL **locale jetable**. Voir `docs/maintenance/V49_CLOTURE_ET_SECURITE.md` pour les critères de QA et `scripts/run-v496-postgres.mjs` pour les protections de cible. Ce banc teste l'enveloppe transactionnelle synthétique, **pas** le scoring ou un historique réel.

## Statut final

Une fois la recette locale verte et les commits réalisés, V4.9 peut être clôturée au niveau laboratoire. Le déploiement du scoring V4 dans le jeu reste interdit tant que la calibration statistique et les preuves transactionnelles de production ne sont pas établies.
