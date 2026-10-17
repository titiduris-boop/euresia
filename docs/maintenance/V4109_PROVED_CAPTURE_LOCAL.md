# Eurésia V4.10.9 — Chaîne persistante de preuves, PostgreSQL local

## Objectif et état
La version V4.10.9 **ne déploie aucun nouveau scoring**. Elle démontre uniquement la capacité d'un laboratoire PostgreSQL **local, jetable et isolé** à relier, de manière atomique :
- une présentation publique préparée par le serveur et sa preuve canonique UTF-8 V4.10.7 ;
- la réponse canonique, son événement d'apprentissage et son lien immuable avec cette présentation ;
- les captures transactionnelles aux frontières avant/après d'une mission.

Pour rendre la nouvelle transaction correcte sous MVCC PostgreSQL, la fonction de lecture `public_question_proof_v4107` passe de `STABLE` à `VOLATILE` **dans le seul laboratoire local** : cela ne lui donne aucun droit d'écriture mais lui permet de voir la présentation insérée dans la même instruction. L'audit V4.10.9 adopte la même visibilité après la clôture transactionnelle.

Les tables utilisées sont dans le schéma privé euresia_v496_lab. Aucun schéma public, table V0.1, XP, classement ou compte Supabase n'est touché.

## Correctif V4.10.9.1 (PostgreSQL)
L'expression PL/pgSQL `IF ... IS DISTINCT FROM CASE WHEN ... END THEN` du contrôle d'idempotence causait une erreur de syntaxe PostgreSQL (ligne 103 à la création de la fonction). Elle est remplacée par une comparaison booléenne explicite, avec refus des valeurs de reçu absentes ou hors `true`/`false`. Aucun changement fonctionnel du scoring, aucun accès production.

## Deux transactions volontairement distinctes
L'interaction du joueur sépare nécessairement deux opérations :
1. **Émission :** issue_proved_presentation_v4109 verrouille joueur/mission, émet la présentation V4.10.6, calcule la preuve V4.10.7, puis enregistre la preuve immuable V4.10.9 dans **une même transaction**. Une erreur d'empreinte, de version ou d'insertion annule l'émission complète.
2. **Réponse :** submit_proved_answer_v4109 vérifie que la preuve a été réellement conservée et correspond au rendu. Elle fait ensuite appel au V4.10.6 existant : la réponse canonique, le journal et le lien sont enregistrés ensemble, ou entièrement annulés.

Les réessais identiques retournent le reçu initial. Un identifiant de présentation différent ou un digest de réponse contradictoire est refusé. Les questions émises par une ancienne procédure sans preuve V4.10.9 **ne sont pas complétées rétroactivement**.

## Critères de qualité vérifiés
- Préparation concurrente : exactement un reçu initial, un reçu réutilisé.
- Réponse concurrente : exactement une réponse et un lien sans double comptage.
- Transaction abandonnée lors d'un échec artificiel de preuve ou de lien.
- Isolation par joueur et ordre des étapes.
- Fermeture refusée si la chaîne des preuves est incomplète.
- Deux snapshots après clôture, **score toujours NULL**.
- Tables immuables, RLS, fonctions SECURITY INVOKER, accès PUBLIC/anon/authenticated révoqués.

## Recette Windows (Docker Desktop, aucun port réseau exposé)
~~~powershell
git pull --ff-only origin feat/v410-scoring-readiness
node scripts/test-v410-postgres-static.mjs
powershell -ExecutionPolicy Bypass -File scripts/qa-v410-local-postgres.ps1
npm run check:local
npm run build
~~~

Résultats attendus :
- PASS V4.10.9: atomic issue+proof, atomic answer+link, rollback...
- PASS V4.10.9 disposable PostgreSQL: 1 proof, 1 answer, 1 link...
- Code de sortie 0.

**Pas d'exécution PostgreSQL attestée par une simple compilation Vercel.** Cette validation doit passer dans le Docker Desktop local avant d'être considérée comme acquise.

## Ce que la version ne prouve PAS
- Pas d'attestation réelle que le navigateur a affiché les choix.
- Pas de transaction sur les tables des joueurs réels.
- Pas de raccordement réseau du site hébergé à PostgreSQL local.
- Pas de calibration statistique de la difficulté ou du nouveau niveau.
- Pas de reconstruction fiable des anciens états avant/après.
- Pas de déploiement du moteur candidat V4.

Le scoring officiel reste V0.1. Ne pas copier les scripts SQL dans l'éditeur Supabase ni activer le nouveau moteur sur la production.

## Étape suivante, soumise aux résultats de recette
Comparer les chemins d'API existants à ce protocole dans un banc d'intégration authentifié, puis valider les garanties transactionnelles, les règles RLS et un dispositif de retour arrière avant toute migration réelle.
