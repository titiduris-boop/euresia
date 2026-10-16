# Eurésia V4.10.1 — Audit de préparation du scoring

Ce jalon ajoute une page **administrateur, lecture seule** : /admin/v4-lab/readiness.

Les informations affichées sont exclusivement des **comptages agrégés** issus de requêtes Supabase head: true, count: exact. Aucune réponse privée, identifiant de joueur ou événement XP n'est chargé par ce laboratoire. requireAdminV1() est exécuté avant la création du client privilégié. Une erreur de requête ou des comptages incohérents bloquent l'audit au lieu de transformer l'erreur en zéro.

Le laboratoire transactionnel V4.9.6 a été validé le 16 octobre 2026 sur PostgreSQL 17 local, incluant les écritures concurrentes et le rejeu idempotent. **Cette recette n'atteste pas encore le flux réel /api/attempts.**

Il demeure interdit de substituer Candidate 4/V4.9.1 à V0.1, d'attribuer des deltas historiques V4, de réécrire les XP ou d'activer les fonctions SQL expérimentales sur Supabase production avant une recette d'intégration et une revue de sécurité.

## Recette

node scripts/test-scoring-v410-evidence-audit.mts
npm run check:local
npm run build

Ouvrir /admin/v4-lab/readiness en administrateur et comparer les comptes aux agrégats. En navigation InPrivate, vérifier qu'un compte ordinaire est redirigé. Le test du code est insuffisant pour attester seul le refus serveur.

## Limitations
- Réponses historiques partiellement versionnées ; présentation immuable non attestée.
- Contexte QCM (options et distracteurs) incomplet.
- Absence de paires V4 historiques avant/après transactionnellement attestées.
- Données limitées pour une calibration prédictive indépendante.
- Contrat SQL isolé non raccordé à l'API de réponse réelle.
- Activation V4 bloquée par le contrôle de release V4.10.

La suite est un dispositif de capture transactionnelle en environnement isolé, un shadow mesuré, une calibration hors échantillon et enfin une bascule progressive avec plan de rollback.
