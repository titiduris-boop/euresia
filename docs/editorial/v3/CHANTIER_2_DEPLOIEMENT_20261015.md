# Chantier 2 — déploiement progressif (15 octobre 2026)

- Nouvelle politique de sélection `adaptiveMissionCeilingV3`, commit fonctionnel `b3d72befab49485b83a76ea0d26b1fb4d8188dc7`.
- Mise à jour E2E pour le passage automatique des QCM/vrai-faux en duels, commit `62e5462574b5ebd02ef2b23023ce5507d9712c4d`.
- CI du commit `62e5462` : Culture G V3 SQL staging **PASS**, stabilité **PASS**, contenu V2 PostgreSQL **PASS**, catalogue éditorial **PASS**, diagnostic **PASS**, contenu Mathis **PASS**, navigateur isolé V2 **PASS**.
- Suite « Anonymous pseudo isolated acceptance » : **FAIL** sur scénario Express /next : 500 `Unable to advance Express session` dans le parcours de compte permanent. Cette anomalie n'est **pas** considérée comme corrigée et doit être diagnostiquée indépendamment ; ne pas annoncer une recette 100 % verte.
- Déploiement production Vercel : `dpl_82ZYSjPvrk5VjdRioW9KxAFpkqTr`, commit `62e5462574b5ebd02ef2b23023ce5507d9712c4d`, `READY`, alias `euresia.vercel.app`, pas d'erreur d'alias.
- Vérification SQL Supabase `ishxjyxupdjooiundlfq` : release active `culture-g-v3-1a211cb333447f7f`, 900 interactions V3, 300 connaissances, 923 interactions V2 préservées, 20 profils et 424 réponses historiques présentes.
- Aucune nouvelle migration SQL ni altération des ratings/XP au cours de ce déploiement.

## Règles déployées
Un élargissement de difficulté d'un cran maximum est possible lorsque moins de 3 missions restent éligibles dans le domaine et après 2 complétions récentes de ce domaine ; KR inconnu => difficulté maximale 3. Les moteurs V2 restent inchangés.

## Prochaine anomalie prioritaire
Isoler le serveur `/api/sessions/express-v1/next` dans la CI d'acceptation anonyme et journaliser sans secret la cause SQL/API 500, puis corriger avec test de non-régression. Cette anomalie n'a pas été levée par le correctif du test de duel.
