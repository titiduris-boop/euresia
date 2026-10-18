# Culture G V3 — Porte de publication production (14 octobre 2026)

**BLOQUÉE — ne pas activer V3 sur Supabase.**

## Constats directement vérifiés
- Preview Vercel du commit `a6be0cad0b64315ec07cee8360050a87d80d40f7` : READY (`dpl_6zzUuZMZP9JqW7f5DHSHrZjj66uX`), cible preview seulement.
- Projet Supabase `ishxjyxupdjooiundlfq` : actif ; `content_activation_v2.release_id = culture-g-v2-f67f6a8af8591ee4` ; `interaction_versions_v2` = 1 846 ; schéma `culture_g_v3_staging` absent.
- Aucune exécution GitHub Actions PR accessible associée au SHA susmentionné à la dernière vérification.
- Vercel preview et production ont des variables `CONTENT_VERSIONING_V2` ; présence/valeur de `CONTENT_CATALOG_V3` non démontrée. Ne pas afficher de valeurs de secrets.

## Blocages du protocole actuel
1. `scripts/sql/culture-g-v3-staging-001.sql` et `002-application.sql` refusent toute base non isolée par conception. Ne jamais contourner ce garde-fou en production.
2. L'export reproductible des 900 questions, séparant données publiques et solutions privées, est `NOT_FOR_IMPORT` et n'est pas lui-même une migration versionnée et signée prête pour Supabase hébergé.
3. La migration requiert un passage contrôlé vers `supabase/migrations`, avec audit des privilèges, dépendances SQL, fonctions de duel/défi, triggers et RLS, puis rejeu sur clone isolé du schéma **actuel** de production.
4. Il manque la preuve de CI réussie sur le commit cible, d'un E2E navigateur V3, d'un snapshot préalable des versions/joueurs et d'un rollback applicatif sur le chemin de production.
5. L'activation V3 requiert du code serveur et une release DB cohérents ; un déploiement du seul Next.js ne publie pas les 900 questions.

## Séquence nécessaire
- Construire et versionner un package de release V3 hors secrets : manifeste, hash, schémas et migration testée ; protéger les solutions privées dans l'import serveur.
- Vérifier les écarts de schéma de production en lecture seule, sauvegarder/contrôler les volumes et contraintes, garantir ancienne version immuable.
- Tester une migration de production sur une copie isolée de ce schéma et les 900 interactions, réexécuter en mode idempotent, vérifier le rollback.
- Obtenir des tests CI et navigateur PASS sur le SHA final ; contrôler que le client utilise le protocole versionné et que les anciennes parties se corrigent avec V2.
- Mettre en production le code compatible, puis migrer/installer sous verrou et activer avec CAS; observer erreurs/latences; revenir au pointeur V2 au moindre échec, sans effacer V3.
- Garder une trace de l'identifiant de release, des comptes, checksums, tests et pointeur avant/après.

**Décision de cette intervention : aucune migration ni activation live exécutée, aucun domaine de production réassigné.**
