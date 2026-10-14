# Culture G V3 — Intégration hors ligne et PostgreSQL isolé

Branche `feat/culture-g-v3-integration-staging`, base `6458032`. Aucune modification de production, de Vercel, de `content/nodes` ou du moteur de progression.

## Porte 1 : catalogue reproductible

Le propriétaire accepte les 900 propositions en l'état dans sa demande d'intégration. Cette décision autorise leur préparation technique ; les 96 réserves et les statuts sources restent intacts. Aucun accord de publication n'en découle.

```powershell
node scripts/build-culture-g-v3-staging.mts
node scripts/test-culture-g-v3-staging.mts
node scripts/test-culture-g-v3-catalog.mts --complete
```

Le générateur lit uniquement l'inventaire et les trente lots finaux, et contrôle les empreintes LF des 300 fichiers canoniques sans les modifier. Il n'utilise ni `.env`, ni réseau, ni client de base. Les sept artefacts privés restent dans `artifacts/culture-g-v3/`, ignoré de Git : manifeste, connaissances, interactions publiques, solutions privées, traçabilité éditoriale, correspondance des remplacements, diff exhaustif avant/après. Ne pas servir ce dossier au navigateur. L'empreinte de chaque fichier est figée dans `STAGING_ARTIFACTS_SHA256.json` ; les tests échouent en cas de dérive.

L'export comporte 300 connaissances, 900 interactions, sept domaines. Difficultés : 78 / 329 / 388 / 97 / 8. Le diff contient les 900 lignes, y compris celles dont certains champs restent identiques : 883 énoncés, 895 corrections, 271 payloads publics, 408 solutions et 509 difficultés diffèrent de V2. Les différences de solutions sont des comparaisons JSON, pas un décompte de changements sémantiques de notation. Quatre réponses courtes deviennent QCM ; aucun domaine ne change.

Les 295 connaissances conservées gardent leur UUID ; les cinq remplacements obtiennent des UUIDv5 déterministes dans un namespace dédié, ainsi que leurs quinze interactions. Les anciens UUID et slugs restent dans la correspondance. Il s'agit de 300 emplacements éditoriaux V3, pas d'une suppression des cinq connaissances historiques. Aucun KR ni autre état joueur n'est transféré. Pour une interaction conservée, le nouvel objet immuable se distingue par la clé composée `(release_id, interaction_id)` ; le changement de type ne doit jamais réinterpréter une ancienne version.

Le contrat est volontairement indépendant du format d'import V2 : difficultés et types ne satisfont plus ses invariants. Tous les fichiers portent `NOT_FOR_IMPORT`. Ne pas les passer à `import-all-content`, `stage_content_release_v2` ou une activation réelle. L'identifiant de release dépend du contenu et des sources normalisées LF, sans horodatage ni SHA de commit autoréférent.

Les contrôles couvrent les bonnes clés QCM et les quatre options, les deux valeurs vrai/faux, toutes les variantes courtes et les exemples acceptés/refusés avec le correcteur réel. Les jointures publiques/privées et avant/après sont vérifiées sur les 900 lignes. Quinze sondes rejettent les omissions, doublons, mauvaises identités, dérives de source, niveaux invalides, solutions incohérentes, substitutions erronées et champs privés inattendus. Ces tests ne prétendent pas prouver la vérité factuelle ou la plausibilité de chaque distracteur.

## Suite SQL

`scripts/sql/culture-g-v3-staging-001.sql` constitue la migration expérimentale 001, volontairement hors du répertoire des migrations automatiquement déployables. Elle crée uniquement `culture_g_v3_staging`, inaccessible aux rôles navigateur, avec RLS sans politiques publiques. Les fonctions sont `SECURITY INVOKER`, à `search_path` vide, et réservées au rôle serveur. Elle refuse de s'exécuter sans indicateur de test, nom de base isolée et adresse serveur loopback. Le runner refuse les variables de connexion Supabase/PostgreSQL avant de démarrer ; il ne lit aucun fichier d'environnement.

```powershell
node scripts/test-content-versions-postgres-v2.mjs --native --v3-staging
```

**PASS sur PostgreSQL portable 17.11**, dans un cluster neuf lié à `127.0.0.1`, arrêté dans `finally`. Sous le bac à sable Windows, `pg_ctl` échouait avec `could not create restricted token: error code 87` ; la commande a réussi avec l'autorisation d'exécution locale hors sandbox. Aucun identifiant hébergé, sauvegarde réelle ou service payant n'est utilisé. Docker n'a pas été exécuté localement ; la nouvelle CI utilise son backend Docker existant.

La suite V2 complète s'exécute d'abord : chaîne réelle des migrations, dix-huit anciennes missions et diagnostic, snapshots de défis/duels, présentations, propriété des tentatives, immutabilité, droits, retry, concurrence d'activation, rollback et deux restaurations natives. La phase V3 clone cette base **de fixtures** dans une autre base isolée, ajoute 300/900 lignes éditoriales synthétiques aux UUID inventoriés et importe deux catalogues privés de 900 interactions. Ces fixtures ne reproduisent pas la taxonomie thématique réelle ni des joueurs de production.

Les assertions V3 vérifient les nouvelles identités et toutes les clés étrangères, l'import identique rejoué, le refus atomique d'un import incomplet, d'un mauvais appariement, d'une mauvaise clé QCM et d'une fuite de solution dans le payload public. Les versions et présentations sont immuables. Les anciennes présentations retrouvent leurs solutions ; le rollback du pointeur **privé de test** conserve les présentations et réponses V3. Un état initial périmé est refusé. Les empreintes de **toutes** les tables publiques avant/après sont identiques, ce qui inclut les fixtures d'XP, KR, classement, badges, amis, duels, diagnostics et parties suspendues. Les tests applicatifs V2 préexistants restent distincts des tests de contrat V3.

Le reçu SQL local est généré dans `artifacts/culture-g-v3/postgres-proof.json`. La CI `culture-g-v3-staging.yml` rejoue export, snapshot, protections, tests SQL, lint et TypeScript, sans secret ni accès hébergé, puis archive les JSON de staging pendant sept jours. Sa réussite distante doit être observée séparément ; un fichier de workflow n'est pas une exécution réussie.

## Validation locale et limites

Les commandes suivantes ont toutes réussi (codes de sortie 0) sur cette implémentation :

```text
node scripts/test-culture-g-v3-staging.mts
node scripts/test-culture-g-v3-catalog.mts --complete
node scripts/build-culture-g-v3-staging.mts
node scripts/test-content-model-v2.mts
node scripts/test-content-quality-v2.mts
node scripts/audit-content-quality-v2.mjs --check
node scripts/test-content-versions-v2.mts
node scripts/test-content-versions-postgres-v2.mjs --native --v3-staging
node scripts/test-culture-g-v3-progression-proposal.mts
node scripts/test-short-answer-grading-v1-6.mts
node scripts/test-session-engine-v1.mjs
node scripts/test-mission-gameplay-v2.mts
node scripts/test-duels-v1.mts
node scripts/test-diagnostic-two-stage-v1-6.mts
npm run lint
npx tsc --noEmit
git diff --check
```

Les cinquante fiches historiques sont protégées ; Histoire 157, Sciences 204, Arts 308, Géographie 46 et Institutions 241 cas passent. Correcteur : 66 cas ; duels : 484 comparaisons historiques ; moteur de session : dix suites locales. L'audit **V2 inchangé** garde 30 avertissements, sans erreur bloquante : ce nombre n'est pas une mesure de qualité V3. Les journaux de refus de présentation et d'échec de stockage injecté sont des cas négatifs attendus. Les avertissements Node `MODULE_TYPELESS_PACKAGE_JSON` préexistent ; aucun changement global de type de module n'est introduit.

La release de staging est `culture-g-v3-1a211cb333447f7f`, empreinte complète `1a211cb333447f7fc1453243f59ba224713dae51876003e7937c69585307c41c`. La décision propriétaire accepte les réserves en l'état ; elle ne transforme pas leurs statuts en validations factuelles individuelles.

**Reste à faire avant une recette V3 applicative** : adapter la résolution des versions et la sélection aux nouveaux objets, matérialiser les nouvelles connaissances avec leur taxonomie, reprendre les missions/étapes associées, intégrer les quatre changements de format et les difficultés, puis démontrer les parcours V2/V3 concurrents de bout en bout (diagnostics, Express, défis, duels, badges et parties suspendues). La progression adaptative du plan reste séparée et inchangée. La sauvegarde, le contrôle des changements concurrents réels et une procédure de rollback applicative V3 doivent être préparés avant toute future activation. Aucun test de navigateur V3 ni activation publique V3 n'a été réalisé ici.

Les sources techniques consultées pour les frontières de schéma et de privilèges sont la [documentation PostgreSQL 17](https://www.postgresql.org/docs/17/ddl-schemas.html) et la [documentation RLS Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security). Le changelog Markdown Supabase n'était pas lisible par l'outil web ; aucune évolution non vérifiée de l'API Supabase n'est utilisée. Les guides locaux Supabase et PostgreSQL ont été appliqués à cette préparation isolée. Aucun MCP Supabase, commande de déploiement, fusion ou opération sur main n'a été utilisé.
