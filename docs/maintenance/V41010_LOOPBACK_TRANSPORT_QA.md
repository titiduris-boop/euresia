# Eurésia V4.10.10 — Recette HTTP de bout en bout en local

## Statut
Banc **HTTP local uniquement**, non connecté aux routes Next.js, ni au Supabase réel. Aucun déploiement du nouveau score. Ce test appartient à la branche de préparation.

## Chaîne complète
Un petit serveur Node est ouvert sur **127.0.0.1** avec un port éphémère. Un client HTTP lui envoie les étapes d'une mission fictive à deux questions QCM. Les sessions d'essai sont des jetons aléatoires en mémoire, associés côté serveur à deux utilisateurs factices dans la base. Il ne s'agit **PAS** d'une authentification Supabase de production.

- **POST /presentation** : l'identité est extraite du jeton de test (pas du JSON), l'ID de présentation est déterminé côté serveur, et \`issue_proved_presentation_v4109\` émet présentation + empreinte immuable.
- **POST /answer** : contrôle de l'identité du propriétaire, de la présentation réellement enregistrée, du choix parmi ceux affichables ; un digest canonique expérimental est calculé côté serveur ; \`submit_proved_answer_v4109\` conserve la réponse et son lien atomiquement. Les réponses ne sont pas corrigées : aucune solution secrète n'est lue et aucun score ou XP n'est calculé.
- **POST /finish** : ferme la mission seulement si les deux questions ont leur preuve complète.

Tous les refus sont neutres vis-à-vis du client, sans divulgation d'erreurs SQL. Chaque requête SQL passe par \`docker compose exec\` sur l'unique base locale éphémère.

## Scénarios testés
Jeton absent ; usurpation dans le corps de requête ; propriétaire étranger ; étape future ; réponse sans présentation ; émission concurrente (1 création, 1 réessai) ; option invalide ; champs supplémentaires ; réponse étrangère ; soumission concurrente ; contradiction au réessai ; tentative de clôture prématurée ; mission complète ; doubles soumissions après clôture ; audit des 2 présentations, 2 réponses, 2 liens, 2 snapshots, 0 score.

## Exécution
~~~powershell
git pull --ff-only origin feat/v410-scoring-readiness
node scripts/test-v410-postgres-static.mjs
powershell -ExecutionPolicy Bypass -File scripts/qa-v410-local-postgres.ps1
npm run check:local
npm run build
~~~

Le runner démarre Docker **en mémoire tmpfs**, exécute toutes les migrations de test et termine par la recette V4.10.10, puis détruit le conteneur et le réseau. Le programme HTTP ne peut pas tourner en dehors de ce contexte jetable.

## Limites et décision d'architecture ultérieure
Cette phase valide le **transport HTTP local + les transactions PostgreSQL** ; elle ne démontre pas l'authentification avec l'app Eurésia réelle, l'attestation d'affichage dans le navigateur ni l'absence de régression des routes Next.js pendant une mission réelle. Les identifiants, les jetons et les choix sont fictifs ; le hash de réponse sert uniquement au contrôle de réessai. Ne jamais réutiliser ces jetons d'essai en production.

Le PostgreSQL Docker local ne fournit **aucune persistance accessible par Vercel en production**. Pour déployer un scoring réellement enregistré dans Eurésia, il faudra choisir une base PostgreSQL hébergée accessible à l'application (une offre gratuite peut convenir sous réserve des limites), ou une autre architecture avec un backend hébergé. Aucun achat, migration distante ou activation du scoring n'est réalisé ici.
