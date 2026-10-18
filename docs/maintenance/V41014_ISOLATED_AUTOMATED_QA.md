# Eurésia V4.10.14 — Porte CI sans déploiement du scoring

**Objet :** automatiser les tests locaux du laboratoire PostgreSQL gratuit, indépendamment des données des joueurs.

- Workflow dédié `.github/workflows/v410-isolated-release-gates.yml` lancé sur push de `feat/v410-scoring-readiness`.
- Runner Linux GitHub Actions, Node 24, installation verrouillée via `npm ci`.
- `npm run check:local` : TypeScript, lint, moteur, routeurs, tests V4.10.11-13.
- Exécution de la porte de scoring V4.10 : **elle doit continuer à REFUSER** la mise en service tant que les 10 critères ne sont pas démontrés.
- Docker Compose local jetable, sans publication réseau et sans accès Supabase, chargé par `qa-v410-local-postgres.ps1`.
- SQL transactionnel V4.10.2 à V4.10.9, sécurité RLS, idempotence, réessais sous concurrence, restauration sur échec, transport HTTP localhost.
- Aucun secret Supabase, aucune migration, aucune branche de base payante, aucune écriture en production.

## Politique de publication

Ce workflow est nécessaire mais **pas suffisant** pour remplacer V0.1. La compilation Vercel READY et le constat de l'audit réel V4.10.13 restent également requis. Les pages d'administration sont protégées et les précontrôles authentifiés restent fermés en production ; aucun score V4 ne doit être accessible aux joueurs.

Le prochain chantier scientifique est la calibration C4 sur des réponses attestées, un échantillon indépendant, des niveaux/formats distincts et une stratégie de retour arrière. Les 485 réponses historiques dont aucune n'a de présentation persistante ne peuvent être requalifiées rétroactivement.

Pour le poste Windows, les mêmes contrôles sont disponibles via :

```powershell
git pull --ff-only origin feat/v410-scoring-readiness
npm run check:local
powershell -ExecutionPolicy Bypass -File scripts/qa-v410-local-postgres.ps1
npm run build
```

## Limitation du runner GitHub

Au premier lancement GitHub Actions du 17/10/2026, le job est terminé en échec avant toute étape observable et aucun journal de job n'est disponible. Cela **ne valide pas** les QA PostgreSQL. En attendant un runner fonctionnel, le workflow reste manuel et ne bloque pas chaque push. Le contrôle Vercel est renforcé avec une étape NPM `prebuild` (lint, tests statiques, gardes d'activation). La recette SQL Docker est confirmée séparément sur le poste Windows ; ne pas l'assimiler à une CI indépendante. Aucun score V4 n'est activé.
