# Eurésia V3 — état réel après installation du schéma

Date : 14 octobre 2026.

## Exécuté

- CI V3 isolée : PASS sur l'exécution `38637657516`, incluant le test du script candidat sur base clonée avec 1 800+ versions.
- Migration SQL issue de `scripts/sql/culture-g-v3-production-candidate.sql` appliquée par connecteur Supabase au projet `ishxjyxupdjooiundlfq`, sous le nom `culture_g_v3_schema_20261014` ; succès confirmé par l'outil.
- Vérification SQL immédiate : schéma `culture_g_v3_staging` présent, **0 release importée**, `content_activation_v2.release_id=culture-g-v2-f67f6a8af8591ee4`, **1 846 interactions versionnées historiques** toujours présentes.
- Aucune activation de release ni promotion Vercel.

## Bloquant pour publier les 900 questions

L'import de 300 connaissances / 900 interactions / 900 solutions privées doit utiliser un seul package éditorial signé et être contrôlé dans la transaction du rôle serveur. Les artefacts GitHub Actions sont toujours `NOT_FOR_IMPORT`; ne pas exposer `private-solutions.json` au frontend ni au dépôt public. Exécuter l'import validé, puis appeler `culture_g_v3_staging.install_application(release)` et vérifier 900 versions, 300 connaissances, cinq substitutions sans KR transféré et corrections V2 persistantes.

Déployer une version serveur compatible, activer les deux feature flags `CONTENT_VERSIONING_V2=1` et `CONTENT_CATALOG_V3=1` avec vérification de l'environnement cible, réaliser recette et rollback; n'activer la release V3 qu'ensuite. Aucun de ces derniers actes n'a été réalisé.

La liaison entre le projet Vercel `euresia` et la référence Supabase `ishxjyxupdjooiundlfq` n'a pas pu être certifiée par la lecture des valeurs d'environnement du connecteur. Contrôler ce point impérativement avant la promotion.

## Rollback

Le pointeur reste sur V2 ; aucune action immédiate n'est requise. Ne pas supprimer les tables historiques ni utiliser la migration expérimentale pour changer la release. Toute activation doit employer l'activateur versionné avec CAS et une application compatible.
