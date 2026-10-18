# Eurésia V4.10.7 — Preuves publiques UTF-8 versionnées

## Résultat
V4.10.7 établit un format de digest commun entre le serveur Node et le laboratoire PostgreSQL local. Il ajoute une empreinte supplémentaire aux prévisualisations administrateur V4.10.5 des deux API réelles. Le moteur V0.1 reste officiel. Aucune donnée joueur, XP, classement ou progression n'est modifiée par ce digest.

## Le protocole v4107-utf8-length-v1
L'entrée est une chaîne UTF-8 contenant l'en-tête littéral "EURESIA-V4107-PUBLIC-QUESTION-V1" suivi d'un saut de ligne, puis les champs suivants dans un ordre fixe, chacun encodé longueur en octets décimale + deux-points + texte UTF-8 brut :

1. Identifiant de mission (UUID normalisé en minuscules).
2. Identifiant d'étape (UUID en minuscules).
3. Release de contenu.
4. Identifiant de question (UUID en minuscules).
5. Type : qcm, true_false ou short_answer.
6. Difficulté éditoriale issue d'une source fiable, de 1 à 5.
7. Énoncé exact.
8. Nombre de choix QCM.
9. Pour chaque choix dans l'ordre effectivement préparé : identifiant, libellé.

Un changement d'énoncé, d'accent, de longueur d'octet UTF-8, d'ordre des options, de version, de difficulté ou d'étape change le digest. Aucune normalisation Unicode n'est appliquée. Les données de solution, la réponse et les données de l'utilisateur sont exclues.

## Vecteur croisé de contrôle
Une question synthétique française avec caractères accentués et symbole Unicode doit produire, dans Node et PostgreSQL, la même empreinte de référence :

sha256:6d70f414a8cf6bf173dcb72aeaaea4d79550e20f9fa729b5e7d0827710d41c0c

Le contrôle Node passe localement. Le test PostgreSQL réel doit encore être exécuté par le propriétaire de l'environnement Windows avec Docker Desktop. Le test SQL compare son résultat à cette référence et annule les fixtures avec ROLLBACK.

## Autorisation et limites
Le protocole n'est pas actif dans l'expérience joueur. Les API /api/mission-runs/questions et /api/attempts ne produisent une réponse v4107CanonicalProof que dans l'option V4.10.5 préexistante : administration server-side, consentement explicite v4105ReadOnlyPreview=true, variable serveur V4105_READ_ONLY_PREVIEW=1, environnement de preview ou développement, et mission authentifiée du propriétaire.

La fonction SQL est SECURITY INVOKER, dans un schéma privé local, sous RLS avec révocations PUBLIC/anon/authenticated, et ne modifie pas les tables du jeu. La difficulté est enregistrée dans une table synthétique immutable par un opérateur du laboratoire, jamais depuis le navigateur. Le SQL ne doit pas être exécuté dans Supabase.

L'empreinte calculée n'est PAS une signature, ni la preuve de rendu navigateur, ni une preuve pédagogique, ni une estimation calibrée. Elle n'est pas comparable aux hashes historiques de V4.10.4 (jsonb::text), ni à l'ancien digest JSON de V4.10.5.

## Recette Windows
Depuis la branche feat/v410-scoring-readiness, à la racine du projet :

~~~powershell
git pull --ff-only origin feat/v410-scoring-readiness
node scripts/test-v4107-public-proof.mts
node scripts/test-v410-postgres-static.mjs
powershell -ExecutionPolicy Bypass -File scripts/qa-v410-local-postgres.ps1
npm run check:local
npm run build
~~~

Attendu : PASS V4.10.7 Node canonicalization et PASS V4.10.7 PostgreSQL / Node golden UTF8 digest. La recette PostgreSQL reste obligatoire pour valider la parité réelle.

## Après V4.10.7 — étapes non encore validées
- Raccorder une émission/réception persistantes sur une transaction réelle entièrement nouvelle et autorisée, avec véritable preuve du contenu retourné au client (pas une simple hypothèse sur l'affichage).
- Auditer RLS, rollback, idempotence et récupération des vieux clients sur banc de recette.
- Reconstituer les états avant/après futurs avec un protocole enregistré, sans fabriquer de preuves pour les missions historiques.
- Constituer des observations indépendantes et calibrer le modèle candidat. Aucun déploiement de score V4 sans une décision formelle sur les critères release-gate.
