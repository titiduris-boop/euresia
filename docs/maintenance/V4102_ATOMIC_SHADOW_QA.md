# Eurésia V4.10.2 — Transaction atomique canonique + shadow (laboratoire local)

## Résultat recherché
La QA V4.9.6 attestait la sérialisation du journal de preuves et les réessais. V4.10.2 ajoute une **table de réponses canoniques fictives** et une fonction **commune, transactionnelle** qui associe dans une même commande PostgreSQL l'enregistrement de la réponse et son enveloppe shadow. Il s'agit d'un **prototype technique isolé**.

## Architecture et sécurité
- Schéma privé : euresia_v496_lab, aucune table public.* modifiée.
- Fonction \`submit_canonical_with_shadow_v4102\` SECURITY INVOKER, pas d'accès aux rôles anon/authenticated.
- Verrouillage par joueur, ordre canonique des étapes, version catalogue obligatoire.
- Deux invocations simultanées avec le même identifiant créent une réponse et un événement uniques.
- Un échec de la seconde écriture annule également l'événement et la première photo.
- Rejeu contradictoire refusé, réponse canonique immuable, audit sans score publié.
- Les empreintes SHA-256 des entrées sont **cohérentes structurellement**, mais ne prouvent pas l'origine de leur contenu ni la présentation effective.
- Aucun score C4 calculé ni sauvegardé ; aucun XP touché ; \`historicallyAttested: false\`.

## Validation locale
\`\`\`powershell
git pull --ff-only origin feat/v410-scoring-readiness
node scripts/test-v410-postgres-static.mjs
powershell -ExecutionPolicy Bypass -File scripts/qa-v410-local-postgres.ps1
\`\`\`
Le runner crée un PostgreSQL 17 jetable et exécute, dans l'ordre :
1. sql/v496_isolated_lab.sql
2. sql/v496_isolated_qa.sql (ROLLBACK)
3. sql/v4102_local_atomic_shadow.sql
4. sql/v4102_local_atomic_shadow_qa.sql (ROLLBACK)
5. les deux tests réels de concurrence v410 et v4102

Le laboratoire est détruit automatiquement après les tests.

## Limite déterminante
**Ceci n'est PAS la transaction du jeu actuel** : le vrai chemin \`/api/attempts\` continue à insérer dans \`public.attempts\`, puis actualiser V0.1 séparément. Il ne faut ni remplacer son appel par cette fonction de laboratoire, ni installer ces SQL sur Supabase de production. La prochaine étape est de préparer l'intégration réelle, avec présentation immuable créée côté serveur, procédures d'autorisation et tests de migration sur base isolée.

Le scoring V4 reste désactivé ; la validation scientifique indépendante et le contrôle de mise en service V4.10 demeurent requis.
